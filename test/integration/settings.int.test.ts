// Settings that are only about you: how new trips start, the name others see,
// times and units, signed-in devices and changing your email address.

import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CurrentUser } from "@/server/session";
import { auth } from "@/lib/auth";
import { parseExploreFilters } from "@/lib/explore";
import { ANONYMOUS_AUTHOR } from "@/lib/sharing";
import { setSaved, copyTrip } from "@/server/actions/sharing";
import { createTrip } from "@/server/actions/trips";
import {
  requestEmailChange,
  saveDisplayPrefs,
  setDefaultVisibility,
  setShowNamePublicly,
  signOutDevice,
  signOutOtherDevices,
} from "@/server/actions/settings";
import { getCopySource, getSharedTrip, listPublicTrips, listSavedTrips } from "@/server/shared-trips";
import { RedirectError } from "./errors";
import { db, makeTrip, makeUser, signInAs } from "./helpers";

const sent = vi.hoisted(() => [] as { to: string; subject: string; text: string }[]);
vi.mock("@/server/email", () => ({
  emailConfigured: () => false,
  sendEmail: async (email: (typeof sent)[number]) => {
    sent.push(email);
  },
}));

let me: CurrentUser;
let friend: CurrentUser;
let stranger: CurrentUser;

beforeEach(async () => {
  me = await makeUser("Ana");
  friend = await makeUser("Ben");
  stranger = await makeUser("Cleo");
  signInAs(me);
});

function tripForm(title: string) {
  const fd = new FormData();
  for (const [k, v] of Object.entries({ title, types: "OTHER", startDate: "", endDate: "", currency: "EUR", budget: "", travellers: "1", description: "", coverImageUrl: "" })) {
    fd.set(k, v);
  }
  return fd;
}

/** Runs an action that ends by sending you to the new trip, and returns that trip */
async function newTripFrom(action: () => Promise<unknown>) {
  const err = await action().then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(RedirectError);
  const id = (err as RedirectError).url.match(/^\/trips\/([^?/]+)/)![1];
  return db.trip.findUniqueOrThrow({ where: { id }, select: { visibility: true, publishedAt: true } });
}

describe("how new trips start", () => {
  it("is private unless you choose otherwise", async () => {
    const trip = await newTripFrom(() => createTrip({}, tripForm("Default")));
    expect(trip).toMatchObject({ visibility: "PRIVATE", publishedAt: null });
  });

  it("follows your choice, and a public start counts as published", async () => {
    expect(await setDefaultVisibility("UNLISTED")).toMatchObject({ ok: true });
    expect(await newTripFrom(() => createTrip({}, tripForm("Link only")))).toMatchObject({ visibility: "UNLISTED", publishedAt: null });

    expect(await setDefaultVisibility("PUBLIC")).toMatchObject({ ok: true });
    const pub = await newTripFrom(() => createTrip({}, tripForm("Out there")));
    expect(pub.visibility).toBe("PUBLIC");
    expect(pub.publishedAt).toBeInstanceOf(Date);
  });

  it("never makes copies of other people's trips public", async () => {
    await setDefaultVisibility("PUBLIC");
    const theirs = await makeTrip(friend.id, "PUBLIC");
    expect(await newTripFrom(() => copyTrip(theirs.trip.id, { startDate: "" }))).toMatchObject({ visibility: "PRIVATE" });
  });

  it("refuses anything but the three choices", async () => {
    expect(await setDefaultVisibility("EVERYONE")).toMatchObject({ ok: false });
    expect((await db.user.findUniqueOrThrow({ where: { id: me.id } })).defaultVisibility).toBe("PRIVATE");
  });
});

describe("showing your name on shared trips", () => {
  async function hideMyName() {
    signInAs(me);
    expect(await setShowNamePublicly(false)).toMatchObject({ ok: true });
  }

  it("shows your name and photo by default", async () => {
    await db.user.update({ where: { id: me.id }, data: { image: "https://example.com/ana.jpg" } });
    const f = await makeTrip(me.id, "PUBLIC");
    const shared = await getSharedTrip(f.trip.slug, stranger.id);
    expect(shared?.trip).toMatchObject({ authorName: "Ana", authorImage: "https://example.com/ana.jpg" });
  });

  it("when off, others see the traveller name and no photo, everywhere", async () => {
    await db.user.update({ where: { id: me.id }, data: { image: "https://example.com/ana.jpg" } });
    const f = await makeTrip(me.id, "PUBLIC");
    // First on Explore, whatever else the tests have published
    await db.trip.update({ where: { id: f.trip.id }, data: { publishedAt: new Date("2099-01-01T00:00:00Z") } });
    await hideMyName();

    const shared = await getSharedTrip(f.trip.slug, stranger.id);
    expect(shared?.trip).toMatchObject({ authorName: ANONYMOUS_AUTHOR, authorImage: null });
    expect((await getSharedTrip(f.trip.slug, null))?.trip.authorName).toBe(ANONYMOUS_AUTHOR);

    const explore = await listPublicTrips(parseExploreFilters({}), { id: stranger.id, homeCurrency: "EUR" });
    expect(explore.trips.find((t) => t.id === f.trip.id)?.authorName).toBe(ANONYMOUS_AUTHOR);

    signInAs(stranger);
    expect(await setSaved(f.trip.id, true)).toMatchObject({ ok: true });
    expect((await listSavedTrips(stranger.id)).find((t) => t.id === f.trip.id)?.authorName).toBe(ANONYMOUS_AUTHOR);

    // A copy credits the traveller, not you
    expect((await getCopySource(f.trip.id, stranger.id))?.ownerName).toBe(ANONYMOUS_AUTHOR);
    const err = await copyTrip(f.trip.id, { startDate: "" }).catch((e: unknown) => e);
    const copyId = (err as RedirectError).url.match(/^\/trips\/([^?/]+)/)![1];
    expect((await db.trip.findUniqueOrThrow({ where: { id: copyId } })).copiedFromAuthor).toBe(ANONYMOUS_AUTHOR);
  });

  it("still shows your name to you and the people you plan with", async () => {
    const f = await makeTrip(me.id, "PUBLIC");
    await db.tripMember.create({ data: { tripId: f.trip.id, userId: friend.id } });
    await hideMyName();
    expect((await getSharedTrip(f.trip.slug, me.id))?.trip.authorName).toBe("Ana");
    expect((await getSharedTrip(f.trip.slug, friend.id))?.trip.authorName).toBe("Ana");
  });

  it("only takes true or false", async () => {
    await expect(setShowNamePublicly("no" as unknown as boolean)).rejects.toThrow();
  });
});

describe("time and units", () => {
  it("saves both choices, for yourself only", async () => {
    expect(await saveDisplayPrefs({ hour12: true, imperial: true })).toMatchObject({ ok: true });
    expect(await db.user.findUniqueOrThrow({ where: { id: me.id }, select: { hour12: true, imperialUnits: true } })).toEqual({
      hour12: true,
      imperialUnits: true,
    });
    expect(await db.user.findUniqueOrThrow({ where: { id: friend.id }, select: { hour12: true, imperialUnits: true } })).toEqual({
      hour12: false,
      imperialUnits: false,
    });
  });

  it("refuses anything else", async () => {
    for (const bad of [null, "12h", { hour12: "yes", imperial: false }, { hour12: true }]) {
      expect(await saveDisplayPrefs(bad)).toMatchObject({ ok: false });
    }
  });
});

describe("signed-in devices", () => {
  async function sessionFor(user: CurrentUser, userAgent = "Mozilla/5.0 (iPhone) Version/18.0 Mobile Safari/604.1") {
    const id = randomUUID();
    await db.session.create({
      data: { id, userId: user.id, token: randomUUID(), userAgent, expiresAt: new Date(Date.now() + 86_400_000) },
    });
    return id;
  }

  it("logs out one of your other devices, never this one or someone else's", async () => {
    const here = await sessionFor(me);
    const phone = await sessionFor(me);
    const theirs = await sessionFor(friend);
    signInAs(me, here);

    expect(await signOutDevice(here)).toMatchObject({ ok: false });
    expect(await signOutDevice(theirs)).toMatchObject({ ok: false });
    expect(await db.session.count({ where: { id: theirs } })).toBe(1);

    expect(await signOutDevice(phone)).toMatchObject({ ok: true });
    expect(await db.session.count({ where: { userId: me.id } })).toBe(1);
  });

  it("logs out everywhere else, keeping this device", async () => {
    const here = await sessionFor(me);
    await sessionFor(me);
    await sessionFor(me);
    const theirs = await sessionFor(friend);
    signInAs(me, here);

    expect(await signOutOtherDevices()).toMatchObject({ ok: true, message: "Logged out of 2 other devices" });
    expect((await db.session.findMany({ where: { userId: me.id }, select: { id: true } })).map((s) => s.id)).toEqual([here]);
    expect(await db.session.count({ where: { id: theirs } })).toBe(1);
  });
});

describe("changing your email address", () => {
  it("checks the new address before anything else", async () => {
    expect(await requestEmailChange("not an email")).toMatchObject({ ok: false, message: "Enter a valid email address" });
    expect(await requestEmailChange(me.email.toUpperCase())).toMatchObject({ ok: false, message: "That's already your email address." });
    expect(await requestEmailChange({ email: "x@example.com" })).toMatchObject({ ok: false });
  });

  it("limits how often you can ask", async () => {
    for (let i = 0; i < 3; i++) await requestEmailChange(`new-${i}-${randomUUID().slice(0, 6)}@example.com`);
    expect(await requestEmailChange(`new-${randomUUID().slice(0, 6)}@example.com`)).toMatchObject({ ok: false, message: /Wait an hour/ });
  });

  /** Signs up through Better Auth, for its own session cookie */
  async function signUpForReal() {
    const email = `mover-${randomUUID().slice(0, 8)}@example.com`;
    const { headers } = await auth.api.signUpEmail({
      body: { name: "Mo", email, password: "a-long-password", acceptTerms: true } as never,
      returnHeaders: true,
    });
    const cookie = headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    return { email, headers: new Headers({ cookie }) };
  }

  it("changes only once the link sent to the new address is opened", async () => {
    const { email, headers } = await signUpForReal();
    const newEmail = `moved-${randomUUID().slice(0, 8)}@example.com`;
    sent.length = 0;

    await auth.api.changeEmail({ headers, body: { newEmail, callbackURL: "/profile/sign-in?email=changed" } });
    const mail = sent.find((m) => m.to === newEmail);
    expect(mail?.subject).toMatch(/Confirm your new/);
    expect(await db.user.count({ where: { email } })).toBe(1); // not yet

    const token = new URL(mail!.text.match(/https?:\/\/\S+/)![0]).searchParams.get("token")!;
    await auth.api.verifyEmail({ query: { token } });
    expect(await db.user.count({ where: { email } })).toBe(0);
    expect(await db.user.count({ where: { email: newEmail } })).toBe(1);
  });

  it("sends nothing to an address that already has an account, and says the same", async () => {
    const { headers } = await signUpForReal();
    sent.length = 0;
    const result = await auth.api.changeEmail({ headers, body: { newEmail: friend.email } });
    expect(result).toMatchObject({ status: true });
    expect(sent.filter((m) => m.to === friend.email)).toEqual([]);
  });
});
