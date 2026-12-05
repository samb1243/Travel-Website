// Entry notes: your own per country (nobody else sees or changes them), only
// for countries on the trip, never shared or copied, gone when you leave.

import { beforeEach, describe, expect, it } from "vitest";
import type { CurrentUser } from "@/server/session";
import { saveCountryEntry, setPassportCountry } from "@/server/actions/entry";
import { leaveTrip } from "@/server/actions/people";
import { copyTrip } from "@/server/actions/sharing";
import { getEntryData } from "@/server/entry";
import { getSharedTrip } from "@/server/shared-trips";
import { RedirectError } from "./errors";
import { db, expectNotFound, makeTrip, makeUser, signInAs } from "./helpers";

let owner: CurrentUser;
let friend: CurrentUser;
let stranger: CurrentUser;
let f: Awaited<ReturnType<typeof makeTrip>>; // one stop: Lisbon, PT

beforeEach(async () => {
  owner = await makeUser("Maya");
  friend = await makeUser("Ben");
  stranger = await makeUser("Stranger");
  f = await makeTrip(owner.id, "PUBLIC");
  await db.tripMember.create({ data: { tripId: f.trip.id, userId: friend.id } });
});

describe("entry notes", () => {
  it("are your own: each planner has theirs", async () => {
    signInAs(owner);
    expect(await saveCountryEntry(f.trip.id, "pt", { done: ["passport", "visa", "visa"], notes: "  e-visa not needed  " })).toEqual({ ok: true });
    signInAs(friend);
    await saveCountryEntry(f.trip.id, "PT", { done: ["health"], notes: "" });

    expect((await getEntryData(f.trip.id, owner.id)).entries.PT).toEqual({ done: ["passport", "visa"], notes: "e-visa not needed" });
    expect((await getEntryData(f.trip.id, friend.id)).entries.PT).toEqual({ done: ["health"], notes: null });
  });

  it("only for countries on the trip, with known checks", async () => {
    signInAs(owner);
    expect(await saveCountryEntry(f.trip.id, "JP", { done: [], notes: "" })).toMatchObject({ ok: false });
    expect(await saveCountryEntry(f.trip.id, "XX", { done: [], notes: "" })).toMatchObject({ ok: false });
    expect(await saveCountryEntry(f.trip.id, "PT", { done: ["bribe" as never], notes: "" })).toMatchObject({ ok: false });
    expect(await saveCountryEntry(f.trip.id, "PT", { done: [], notes: "x".repeat(2001) })).toMatchObject({ ok: false });
    expect(await db.countryEntry.count({ where: { tripId: f.trip.id } })).toBe(0);
  });

  it("nobody else can write them", async () => {
    signInAs(stranger);
    await expectNotFound(saveCountryEntry(f.trip.id, "PT", { done: ["visa"], notes: "hi" }));
    expect(await db.countryEntry.count({ where: { tripId: f.trip.id } })).toBe(0);
  });

  it("go when you leave, and never show on shared pages or in copies", async () => {
    signInAs(owner);
    await saveCountryEntry(f.trip.id, "PT", { done: ["visa"], notes: "Secret visa ref 123" });
    signInAs(friend);
    await saveCountryEntry(f.trip.id, "PT", { done: ["visa"], notes: "Ben's note" });
    await expect(leaveTrip(f.trip.id)).rejects.toBeInstanceOf(RedirectError);
    expect(await db.countryEntry.count({ where: { tripId: f.trip.id, userId: friend.id } })).toBe(0);

    signInAs(null);
    expect(JSON.stringify(await getSharedTrip(f.trip.slug, null))).not.toContain("Secret visa ref");
    signInAs(owner);
    const err = await copyTrip(f.trip.id, { startDate: "" }).then(
      () => null,
      (e: unknown) => e,
    );
    const copyId = (err as RedirectError).url.match(/^\/trips\/([^?]+)/)![1];
    expect(await db.countryEntry.count({ where: { tripId: copyId } })).toBe(0);
  });
});

describe("passport country", () => {
  it("is set for yourself only, with a real country or none", async () => {
    signInAs(owner);
    expect(await setPassportCountry("gb")).toEqual({ ok: true });
    expect((await getEntryData(f.trip.id, owner.id)).passportCountry).toBe("GB");
    expect(await setPassportCountry("Narnia")).toMatchObject({ ok: false });
    expect(await setPassportCountry(null)).toEqual({ ok: true });
    expect((await db.user.findUniqueOrThrow({ where: { id: owner.id } })).passportCountry).toBeNull();

    signInAs(null);
    await expect(setPassportCountry("GB")).rejects.toBeInstanceOf(RedirectError);
  });
});
