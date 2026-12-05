// The daily "what's new" email: the others' changes only, once a day, nothing
// already seen, only for people who want it, and its unsubscribe link only
// switches off this kind of email.

import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { CurrentUser } from "@/server/session";
import { openActivity } from "@/server/actions/activity";
import { setActivityEmails, unsubscribeFromEmail } from "@/server/actions/reminders";
import { logActivity } from "@/server/activity";
import { runActivityDigests } from "@/server/activity-digest";
import { unsubscribeToken, unsubscribeUrls } from "@/server/unsubscribe";
import { db, makeTrip, makeUser, signInAs } from "./helpers";

const sent = vi.hoisted(() => [] as { to: string; subject: string; text: string; headers?: Record<string, string> }[]);
vi.mock("@/server/email", () => ({
  emailConfigured: () => false,
  sendEmail: async (email: (typeof sent)[number]) => {
    sent.push(email);
  },
}));

let owner: CurrentUser;
let friend: CurrentUser;
let f: Awaited<ReturnType<typeof makeTrip>>;
const mine = () => sent.filter((e) => [owner.email, friend.email].includes(e.to));
const at = (iso: string) => new Date(iso);

beforeAll(() => {
  process.env.BETTER_AUTH_SECRET ??= "test-secret-for-reminder-links-0123456789";
});

beforeEach(async () => {
  sent.length = 0;
  owner = await makeUser("Maya");
  friend = await makeUser("Ben");
  f = await makeTrip(owner.id, "PRIVATE", "Lisbon long weekend");
  await db.tripMember.create({ data: { tripId: f.trip.id, userId: friend.id } });
});

async function change(actor: CurrentUser, subject: string, when: string) {
  await logActivity({ tripId: f.trip.id, actorId: actor.id, kind: "ITEM_ADDED", subject });
  await db.activityEvent.updateMany({ where: { tripId: f.trip.id, subject }, data: { createdAt: at(when) } });
}

describe("runActivityDigests", () => {
  it("emails each planner the others' changes, not their own", async () => {
    await change(friend, "Ferry", "2031-03-10T09:00:00Z");
    await change(owner, "Hotel", "2031-03-10T10:00:00Z");
    await runActivityDigests(at("2031-03-11T07:00:00Z"));

    const toMaya = mine().find((e) => e.to === owner.email)!;
    const toBen = mine().find((e) => e.to === friend.email)!;
    expect(toMaya.subject).toBe("Ben updated Lisbon long weekend");
    expect(toMaya.text).toContain("Ben added Ferry");
    expect(toMaya.text).not.toContain("Hotel");
    expect(toBen.text).toContain("Maya added Hotel");
    expect(toMaya.headers?.["List-Unsubscribe"]).toContain("k=activity");
  });

  it("sends once a day, then only what's new since", async () => {
    await change(friend, "Ferry", "2031-03-10T09:00:00Z");
    await runActivityDigests(at("2031-03-11T07:00:00Z"));
    await runActivityDigests(at("2031-03-11T19:00:00Z"));
    expect(mine().filter((e) => e.to === owner.email)).toHaveLength(1);

    await change(friend, "Tram pass", "2031-03-11T20:00:00Z");
    await runActivityDigests(at("2031-03-12T07:00:00Z"));
    const second = mine().filter((e) => e.to === owner.email)[1];
    expect(second.text).toContain("Tram pass");
    expect(second.text).not.toContain("Ferry");
  });

  it("leaves out what you've already seen in the Activity panel", async () => {
    await change(friend, "Ferry", "2026-01-01T00:00:00Z");
    await db.activityEvent.updateMany({ where: { tripId: f.trip.id }, data: { createdAt: new Date(Date.now() - 60_000) } });
    signInAs(owner);
    await openActivity(f.trip.id); // seen now
    await runActivityDigests(new Date());
    expect(mine().filter((e) => e.to === owner.email)).toEqual([]);
  });

  it("skips people who switched it off, and trips planned alone", async () => {
    signInAs(owner);
    await setActivityEmails(false);
    await change(friend, "Ferry", "2031-03-10T09:00:00Z");
    const solo = await makeTrip(friend.id, "PRIVATE", "Solo trip");
    await logActivity({ tripId: solo.trip.id, actorId: friend.id, kind: "ITEM_ADDED", subject: "Solo thing" });
    await runActivityDigests(at("2031-03-11T07:00:00Z"));
    expect(mine()).toEqual([]);
  });
});

describe("unsubscribing", () => {
  it("the group-updates link switches off only group updates", async () => {
    signInAs(null);
    // A reminders link can't switch off group updates, nor the other way round
    expect(await unsubscribeFromEmail(owner.id, unsubscribeToken(owner.id, "reminders"), "activity")).toEqual({ ok: false });
    expect(await unsubscribeFromEmail(owner.id, unsubscribeToken(owner.id, "activity"))).toEqual({ ok: false });

    const url = new URL(unsubscribeUrls(owner.id, "activity").page);
    expect(await unsubscribeFromEmail(owner.id, url.searchParams.get("t")!, url.searchParams.get("k")!)).toEqual({ ok: true });
    const me = await db.user.findUniqueOrThrow({ where: { id: owner.id } });
    expect(me).toMatchObject({ activityEmails: false, emailReminders: true });
  });
});
