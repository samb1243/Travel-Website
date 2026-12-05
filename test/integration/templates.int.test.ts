// Starting a trip from one of your own: same stops and bookings on new dates,
// your name for it, your packing list (unticked) along; nothing personal from
// anyone else, and never someone else's packing.

import { beforeEach, describe, expect, it } from "vitest";
import type { CurrentUser } from "@/server/session";
import { addComment } from "@/server/actions/comments";
import { addPackingItem, setPacked } from "@/server/actions/packing";
import { copyTrip } from "@/server/actions/sharing";
import { RedirectError } from "./errors";
import { db, makeTrip, makeUser, signInAs } from "./helpers";

let owner: CurrentUser;
let friend: CurrentUser;
let stranger: CurrentUser;
let f: Awaited<ReturnType<typeof makeTrip>>;

async function copied(input: { startDate: string; title?: string }) {
  const err = await copyTrip(f.trip.id, input).then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(RedirectError);
  const id = (err as RedirectError).url.match(/^\/trips\/([^?]+)/)![1];
  return db.trip.findUniqueOrThrow({ where: { id }, include: { stops: true, items: true, packing: true } });
}

beforeEach(async () => {
  owner = await makeUser("Maya");
  friend = await makeUser("Ben");
  stranger = await makeUser("Stranger");
  f = await makeTrip(owner.id, "PUBLIC", "Lisbon");
  await db.tripMember.create({ data: { tripId: f.trip.id, userId: friend.id } });
});

describe("starting from your own trip", () => {
  it("uses your name for it and moves every date", async () => {
    signInAs(owner);
    const t = await copied({ startDate: "2028-05-01", title: "Lisbon again" });
    expect(t.title).toBe("Lisbon again");
    expect(t.ownerId).toBe(owner.id);
    expect(t.visibility).toBe("PRIVATE");
    expect(t.startDate?.toISOString().slice(0, 10)).toBe("2028-05-01");
    expect(t.stops[0].arriveOn?.toISOString().slice(0, 10)).toBe("2028-05-01");
    // Booked things are back to "To book", confirmation numbers and private notes stay behind
    expect(t.items.every((i) => i.status !== "BOOKED" && i.confirmationCode === null && i.privateNotes === null)).toBe(true);
  });

  it("keeps the original's name (with 'copy') when none is given, and checks the name", async () => {
    signInAs(owner);
    expect((await copied({ startDate: "" })).title).toBe("Lisbon (copy)");
    expect(await copyTrip(f.trip.id, { startDate: "", title: "x".repeat(101) })).toMatchObject({ ok: false, errors: { title: expect.any(String) } });
  });

  it("brings your packing list and the shared one, unticked, but not the others' own lists", async () => {
    signInAs(friend);
    await addPackingItem(f.trip.id, { name: "Ben's book" });
    signInAs(owner);
    await addPackingItem(f.trip.id, { name: "Sun hat" });
    await addPackingItem(f.trip.id, { name: "First aid kit", shared: true });
    const hat = await db.packingItem.findFirstOrThrow({ where: { tripId: f.trip.id, name: "Sun hat" } });
    await setPacked(hat.id, true);
    await addComment(f.item.id, "Group chat");

    const t = await copied({ startDate: "" });
    expect(t.packing.map((p) => [p.name, p.ownerId, p.packed]).sort()).toEqual([
      ["First aid kit", owner.id, false],
      ["Sun hat", owner.id, false],
    ]);
    expect(await db.itemComment.count({ where: { tripId: t.id } })).toBe(0);
  });

  it("a member can start from a trip shared with them, with their own packing", async () => {
    signInAs(friend);
    await addPackingItem(f.trip.id, { name: "Ben's book" });
    const t = await copied({ startDate: "", title: "Ben's Lisbon" });
    expect(t.ownerId).toBe(friend.id);
    expect(t.packing.map((p) => p.name)).toEqual(["Ben's book"]);
  });
});

describe("other people's trips", () => {
  it("copying someone's public trip never includes packing", async () => {
    signInAs(owner);
    await addPackingItem(f.trip.id, { name: "Maya's secret snacks" });
    await addPackingItem(f.trip.id, { name: "Group tent", shared: true });
    signInAs(stranger);
    const t = await copied({ startDate: "", title: "My Lisbon" });
    expect(t.packing).toEqual([]);
  });
});
