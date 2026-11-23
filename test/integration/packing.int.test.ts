// Packing lists: your own list is yours alone (even on a trip planned
// together), the shared list is for the trip's planners only, and none of it
// shows on shared pages or comes along when a trip is copied.

import { beforeEach, describe, expect, it } from "vitest";
import type { CurrentUser } from "@/server/session";
import {
  addPackingItem,
  deletePackingItem,
  savePackingList,
  setPacked,
  startPackingList,
  unpackAll,
  updatePackingItem,
} from "@/server/actions/packing";
import { leaveTrip, removeMember } from "@/server/actions/people";
import { copyTrip } from "@/server/actions/sharing";
import { getPackingList } from "@/server/packing";
import { getSharedTrip } from "@/server/shared-trips";
import { RedirectError } from "./errors";
import { db, expectNotFound, makeTrip, makeUser, signInAs } from "./helpers";

let owner: CurrentUser;
let friend: CurrentUser;
let stranger: CurrentUser;
let f: Awaited<ReturnType<typeof makeTrip>>;

const line = (name: string) => db.packingItem.findFirstOrThrow({ where: { tripId: f.trip.id, name } });

beforeEach(async () => {
  owner = await makeUser("Maya");
  friend = await makeUser("Ben");
  stranger = await makeUser("Stranger");
  f = await makeTrip(owner.id, "PUBLIC");
  await db.trip.update({ where: { id: f.trip.id }, data: { types: ["HIKING"] } });
  await db.tripMember.create({ data: { tripId: f.trip.id, userId: friend.id } });
});

describe("your own list", () => {
  it("starts from suggestions for the trip, without duplicates when asked again", async () => {
    signInAs(owner);
    const first = await startPackingList(f.trip.id, "suggested");
    expect(first).toMatchObject({ ok: true, added: expect.any(Number) });
    const list = await getPackingList(f.trip.id, owner.id);
    expect(list.mine.map((l) => l.name)).toContain("Hiking boots");
    // 4 nights (1–5 May): 5 days of underwear
    expect(list.mine.find((l) => l.name === "Underwear")?.quantity).toBe(5);
    expect(await startPackingList(f.trip.id, "suggested")).toEqual({ ok: true, added: 0 });
  });

  it("is seen and changed only by its owner, even by people planning the same trip", async () => {
    signInAs(owner);
    await addPackingItem(f.trip.id, { name: "Diary" });
    const diary = await line("Diary");
    expect(diary.ownerId).toBe(owner.id);

    expect((await getPackingList(f.trip.id, friend.id)).mine).toEqual([]);
    for (const who of [friend, stranger]) {
      signInAs(who);
      await expectNotFound(setPacked(diary.id, true));
      await expectNotFound(updatePackingItem(diary.id, { name: "Read it", category: "OTHER", quantity: 1 }));
      await expectNotFound(deletePackingItem(diary.id));
    }
    expect(await line("Diary")).toMatchObject({ packed: false, name: "Diary" });
  });

  it("guesses the kind of thing, and checks names and quantities", async () => {
    signInAs(owner);
    await addPackingItem(f.trip.id, { name: "Phone charger", quantity: 2 });
    expect(await line("Phone charger")).toMatchObject({ category: "ELECTRONICS", quantity: 2 });
    expect(await addPackingItem(f.trip.id, { name: "   " })).toMatchObject({ ok: false });
    expect(await addPackingItem(f.trip.id, { name: "x".repeat(81) })).toMatchObject({ ok: false });
    expect(await addPackingItem(f.trip.id, { name: "Socks", quantity: 500 })).toMatchObject({ ok: false });
    expect(await addPackingItem(f.trip.id, { name: "Socks", category: "SHOES" as never })).toMatchObject({ ok: false });
  });

  it("can be saved and used to start the next trip", async () => {
    signInAs(owner);
    await addPackingItem(f.trip.id, { name: "Lucky hat" });
    expect(await savePackingList(f.trip.id)).toEqual({ ok: true });
    const next = await makeTrip(owner.id, "PRIVATE", "Next trip");
    expect(await startPackingList(next.trip.id, "saved")).toEqual({ ok: true, added: 1 });
    expect((await getPackingList(next.trip.id, owner.id)).mine.map((l) => l.name)).toEqual(["Lucky hat"]);

    // Someone else's saved list stays theirs
    signInAs(friend);
    expect(await startPackingList(f.trip.id, "saved")).toMatchObject({ ok: false });
  });
});

describe("the group's shared list", () => {
  it("any planner can add, tick and say who's bringing it; only people on the trip can bring things", async () => {
    signInAs(owner);
    await addPackingItem(f.trip.id, { name: "First aid kit", shared: true });
    const kit = await line("First aid kit");
    expect(kit.ownerId).toBeNull();

    signInAs(friend);
    expect((await getPackingList(f.trip.id, friend.id)).shared.map((l) => l.name)).toEqual(["First aid kit"]);
    expect(await updatePackingItem(kit.id, { name: "First aid kit", category: "HEALTH", quantity: 1, bringerId: friend.id })).toEqual({ ok: true });
    expect(await updatePackingItem(kit.id, { name: "First aid kit", category: "HEALTH", quantity: 1, bringerId: stranger.id })).toMatchObject({
      ok: false,
      errors: { bringerId: expect.any(String) },
    });
    await setPacked(kit.id, true);
    expect(await line("First aid kit")).toMatchObject({ bringerId: friend.id, packed: true });

    signInAs(stranger);
    await expectNotFound(setPacked(kit.id, false));
    await expectNotFound(addPackingItem(f.trip.id, { name: "Sneaky", shared: true }));
    expect(await db.packingItem.count({ where: { name: "Sneaky" } })).toBe(0);
  });

  it("'untick everything' only touches your list and what you're bringing", async () => {
    signInAs(owner);
    await addPackingItem(f.trip.id, { name: "Mine" });
    await addPackingItem(f.trip.id, { name: "Tent", shared: true });
    await addPackingItem(f.trip.id, { name: "Stove", shared: true });
    const [mine, tent, stove] = await Promise.all([line("Mine"), line("Tent"), line("Stove")]);
    await updatePackingItem(tent.id, { name: "Tent", category: "GEAR", quantity: 1, bringerId: owner.id });
    await updatePackingItem(stove.id, { name: "Stove", category: "GEAR", quantity: 1, bringerId: friend.id });
    for (const l of [mine, tent, stove]) await setPacked(l.id, true);

    expect(await unpackAll(f.trip.id)).toEqual({ ok: true, count: 2 });
    expect((await line("Mine")).packed).toBe(false);
    expect((await line("Tent")).packed).toBe(false);
    expect((await line("Stove")).packed).toBe(true);
  });

  it("leaving or being removed takes your list with you, and you're not bringing anything", async () => {
    signInAs(friend);
    await addPackingItem(f.trip.id, { name: "Ben's book" });
    signInAs(owner);
    await addPackingItem(f.trip.id, { name: "Stove", shared: true });
    const stove = await line("Stove");
    await updatePackingItem(stove.id, { name: "Stove", category: "GEAR", quantity: 1, bringerId: friend.id });

    await removeMember(f.trip.id, friend.id);
    expect(await db.packingItem.count({ where: { tripId: f.trip.id, ownerId: friend.id } })).toBe(0);
    expect((await line("Stove")).bringerId).toBeNull();

    // And by leaving
    await db.tripMember.create({ data: { tripId: f.trip.id, userId: friend.id } });
    signInAs(friend);
    await addPackingItem(f.trip.id, { name: "Ben's other book" });
    await expect(leaveTrip(f.trip.id)).rejects.toBeInstanceOf(RedirectError);
    expect(await db.packingItem.count({ where: { tripId: f.trip.id, ownerId: friend.id } })).toBe(0);
  });
});

describe("privacy", () => {
  it("never shows on the shared page or comes along when the trip is copied", async () => {
    signInAs(owner);
    await addPackingItem(f.trip.id, { name: "Secret snack stash" });
    await addPackingItem(f.trip.id, { name: "Group tent", shared: true });

    signInAs(null);
    const shared = await getSharedTrip(f.trip.slug, null);
    expect(shared).toBeTruthy();
    expect(JSON.stringify(shared)).not.toMatch(/Secret snack stash|Group tent/);

    signInAs(stranger);
    const err = await copyTrip(f.trip.id, { startDate: "" }).then(
      () => null,
      (e: unknown) => e,
    );
    const copyId = (err as RedirectError).url.match(/^\/trips\/([^?]+)/)![1];
    expect(await db.packingItem.count({ where: { tripId: copyId } })).toBe(0);
  });
});
