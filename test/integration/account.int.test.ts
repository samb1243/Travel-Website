// Your data: download everything we hold about you (and only you), and delete
// your account for good. Plus: signing up needs the terms ticked.

import { beforeEach, describe, expect, it } from "vitest";
import type { CurrentUser } from "@/server/session";
import { auth } from "@/lib/auth";
import { deleteAccount } from "@/server/actions/account";
import { buildAccountExport } from "@/server/account-export";
import { GET as exportRoute } from "@/app/api/account/export/route";
import { db, makeTrip, makeUser, SECRET_CODE, signInAs } from "./helpers";

let me: CurrentUser;
let friend: CurrentUser;
let mine: Awaited<ReturnType<typeof makeTrip>>;
let theirs: Awaited<ReturnType<typeof makeTrip>>;
let calendarToken: string;

beforeEach(async () => {
  me = await makeUser("Maya");
  friend = await makeUser("Ben");
  mine = await makeTrip(me.id, "PRIVATE", "Maya's Lisbon");
  theirs = await makeTrip(friend.id, "PRIVATE", "Ben's Porto");
  await makeTrip(friend.id, "PRIVATE", "Ben's secret weekend");
  // We plan each other's trips: Ben is on mine, I'm on his Porto trip
  await db.tripMember.create({ data: { tripId: mine.trip.id, userId: friend.id } });
  await db.tripMember.create({ data: { tripId: theirs.trip.id, userId: me.id } });
  // Each of us has a personal packing list on Porto, plus one shared thing
  await db.packingItem.createMany({
    data: [
      { tripId: theirs.trip.id, ownerId: me.id, name: "My sun hat" },
      { tripId: theirs.trip.id, ownerId: friend.id, name: "Ben's own socks" },
      { tripId: theirs.trip.id, ownerId: null, name: "Shared tent" },
    ],
  });
  await db.countryEntry.create({ data: { tripId: theirs.trip.id, userId: friend.id, countryCode: "PT", notes: "Ben's passport note" } });
  calendarToken = `calendar-secret-${Math.random().toString(36).slice(2)}`;
  await db.calendarFeed.create({ data: { tripId: mine.trip.id, userId: me.id, token: calendarToken } });
  await db.itemComment.create({ data: { itemId: theirs.item.id, tripId: theirs.trip.id, authorId: me.id, body: "Maya's comment" } });
  await db.item.create({ data: { tripId: theirs.trip.id, category: "ACTIVITY", title: "Port tasting (Maya added)", createdById: me.id } });
});

describe("download your data", () => {
  it("has your account and every trip you plan, as you see it", async () => {
    const data = await buildAccountExport(me.id, "https://tripster.example");
    expect(data.account.email).toBe(me.email);
    expect(data.trips.map((t) => t.title).sort()).toEqual(["Ben's Porto", "Maya's Lisbon"]);
    const lisbon = data.trips.find((t) => t.title === "Maya's Lisbon")!;
    expect(lisbon.yourRole).toBe("owner");
    expect(lisbon.items[0].confirmationCode).toBe(SECRET_CODE);
    const porto = data.trips.find((t) => t.title === "Ben's Porto")!;
    expect(porto.yourRole).toBe("planner");
    expect(porto.packing.map((p) => p.name).sort()).toEqual(["My sun hat", "Shared tent"]);
  });

  it("leaves out other people's private things, their emails, and secrets", async () => {
    const json = JSON.stringify(await buildAccountExport(me.id, "https://tripster.example"));
    expect(json).not.toContain("Ben's secret weekend");
    expect(json).not.toContain("Ben's own socks");
    expect(json).not.toContain("Ben's passport note");
    expect(json).not.toContain(friend.email);
    expect(json).not.toContain(calendarToken);
    expect(json).not.toMatch(/"(password|token|bytes)"/);
  });

  it("downloads as a file, signed in only", async () => {
    signInAs(null);
    expect((await exportRoute()).status).toBe(401);
    signInAs(me);
    const res = await exportRoute();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toMatch(/^attachment; filename="tripster-data-\d{4}-\d{2}-\d{2}\.json"$/);
    expect(res.headers.get("Cache-Control")).toContain("no-store");
    expect((await res.json()).account.id).toBe(me.id);
  });
});

describe("delete your account", () => {
  it("needs your email typed exactly, and a signed-in user", async () => {
    signInAs(me);
    expect(await deleteAccount("someone@else.example")).toEqual({ ok: false, message: expect.stringContaining("Type your email") });
    expect(await deleteAccount(undefined)).toMatchObject({ ok: false });
    expect(await db.user.count({ where: { id: me.id } })).toBe(1);
  });

  it("deletes you, your trips (also for the people on them) and your comments; leaves others' trips", async () => {
    signInAs(me);
    expect(await deleteAccount(`  ${me.email.toUpperCase()} `)).toEqual({ ok: true });

    expect(await db.user.count({ where: { id: me.id } })).toBe(0);
    expect(await db.trip.count({ where: { id: mine.trip.id } })).toBe(0);
    expect(await db.calendarFeed.count({ where: { userId: me.id } })).toBe(0);
    // Ben's trip stays, without me
    expect(await db.trip.count({ where: { id: theirs.trip.id } })).toBe(1);
    expect(await db.tripMember.count({ where: { tripId: theirs.trip.id } })).toBe(0);
    expect(await db.itemComment.count({ where: { tripId: theirs.trip.id } })).toBe(0);
    expect(await db.packingItem.count({ where: { tripId: theirs.trip.id, name: "My sun hat" } })).toBe(0);
    expect(await db.packingItem.count({ where: { tripId: theirs.trip.id } })).toBe(2);
    // What I added to his trip stays with the trip, no longer linked to me
    const added = await db.item.findFirstOrThrow({ where: { tripId: theirs.trip.id, title: "Port tasting (Maya added)" } });
    expect(added.createdById).toBeNull();
  });
});

describe("signing up", () => {
  // The extra fields aren't in Better Auth's types: they're what the form sends
  const signUp = (body: Record<string, unknown>) => auth.api.signUpEmail({ body: body as never });
  const body = () => ({ name: "Robin", email: `robin-${Math.random().toString(36).slice(2, 8)}@test.example`, password: "a-long-test-password" });

  it("is refused without agreeing to the terms", async () => {
    await expect(signUp(body())).rejects.toMatchObject({ body: { code: "TERMS_NOT_ACCEPTED" } });
    await expect(signUp({ ...body(), acceptTerms: "true" })).rejects.toMatchObject({ body: { code: "TERMS_NOT_ACCEPTED" } });
  });

  it("records when the terms were agreed", async () => {
    const b = body();
    await signUp({ ...b, acceptTerms: true });
    const user = await db.user.findUniqueOrThrow({ where: { email: b.email } });
    expect(user.termsAcceptedAt).toBeInstanceOf(Date);
  });

  it("can't set the date itself", async () => {
    await expect(signUp({ ...body(), acceptTerms: true, termsAcceptedAt: "2000-01-01" })).rejects.toBeTruthy();
  });
});
