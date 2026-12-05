// Family links: a read-only itinerary for people at home, even for a private
// trip, with nothing personal and no prices; each planner controls their own
// link, and it stops working when reset, turned off, or when they leave.

import { beforeEach, describe, expect, it } from "vitest";
import type { CurrentUser } from "@/server/session";
import { addComment } from "@/server/actions/comments";
import { getFamilyLink, resetFamilyLink, turnOffFamilyLink } from "@/server/actions/family";
import { leaveTrip, removeMember } from "@/server/actions/people";
import { getFamilyTrip } from "@/server/shared-trips";
import { RedirectError } from "./errors";
import { db, expectNotFound, makeTrip, makeUser, SECRET_CODE, SECRET_LINK, SECRET_NOTE, signInAs } from "./helpers";

let owner: CurrentUser;
let friend: CurrentUser;
let stranger: CurrentUser;
let f: Awaited<ReturnType<typeof makeTrip>>;

const tokenFor = async (who: CurrentUser) => {
  signInAs(who);
  const r = await getFamilyLink(f.trip.id);
  return r.token!;
};

beforeEach(async () => {
  owner = await makeUser("Maya");
  friend = await makeUser("Ben");
  stranger = await makeUser("Stranger");
  f = await makeTrip(owner.id, "PRIVATE", "Lisbon long weekend");
  await db.tripMember.create({ data: { tripId: f.trip.id, userId: friend.id } });
});

describe("the family view", () => {
  it("shows a private trip's itinerary with no login, and nothing personal or priced", async () => {
    const token = await tokenFor(owner);
    signInAs(friend);
    await addComment(f.item.id, "Group chat secret");
    signInAs(null);

    const view = await getFamilyTrip(token);
    expect(view?.trip).toMatchObject({ title: "Lisbon long weekend", sharedBy: "Maya" });
    const item = view!.stops[0].items[0];
    expect(item).toMatchObject({ title: "Guesthouse in Alfama", notes: "Shared note: ask for the terrace room", cost: null, costInTripCurrency: null });
    const json = JSON.stringify(view);
    for (const secret of [SECRET_CODE, SECRET_NOTE, SECRET_LINK, "Group chat secret", owner.email, friend.email]) {
      expect(json).not.toContain(secret);
    }
    // No price anywhere (checked as fields: random ids can contain any digits)
    expect(json).not.toMatch(/"(cost|costInTripCurrency|totalCost|budget)":\s*\d/);
    expect(json).not.toMatch(/example\.com\/book"/); // booking links left out too
  });

  it("gives the same link until it's reset; reset or turned off, the old one stops working", async () => {
    const first = await tokenFor(owner);
    expect(await tokenFor(owner)).toBe(first);
    signInAs(owner);
    const { token: second } = await resetFamilyLink(f.trip.id);
    expect(second).not.toBe(first);
    expect(await getFamilyTrip(first)).toBeNull();
    expect(await getFamilyTrip(second!)).not.toBeNull();

    await turnOffFamilyLink(f.trip.id);
    expect(await getFamilyTrip(second!)).toBeNull();
  });

  it("each planner has their own; theirs stops working when they leave or are removed", async () => {
    const mayas = await tokenFor(owner);
    const bens = await tokenFor(friend);
    expect(bens).not.toBe(mayas);
    expect((await getFamilyTrip(bens))?.trip.sharedBy).toBe("Ben");

    signInAs(owner);
    await removeMember(f.trip.id, friend.id);
    expect(await getFamilyTrip(bens)).toBeNull();
    expect(await getFamilyTrip(mayas)).not.toBeNull();

    await db.tripMember.create({ data: { tripId: f.trip.id, userId: friend.id } });
    const again = await tokenFor(friend);
    signInAs(friend);
    await expect(leaveTrip(f.trip.id)).rejects.toBeInstanceOf(RedirectError);
    expect(await getFamilyTrip(again)).toBeNull();
  });

  it("only the trip's planners can make one, and made-up links find nothing", async () => {
    signInAs(stranger);
    await expectNotFound(getFamilyLink(f.trip.id));
    expect(await db.familyLink.count({ where: { tripId: f.trip.id } })).toBe(0);
    expect(await getFamilyTrip("not-a-real-token-but-long-enough")).toBeNull();
    expect(await getFamilyTrip("../../etc")).toBeNull();
  });
});
