// Activity and comments: changes are recorded with who made them, repeated
// edits merge, personal packing lists stay out of it, only the trip's planners
// can read the feed or comment, and none of it leaves the group.

import { beforeEach, describe, expect, it } from "vitest";
import type { CurrentUser } from "@/server/session";
import type { ItemFormInput } from "@/lib/validation/item";
import { openActivity } from "@/server/actions/activity";
import { addStop, deleteItem, saveItem, setItemStatus } from "@/server/actions/builder";
import { addComment, deleteComment, loadComments } from "@/server/actions/comments";
import { addPackingItem } from "@/server/actions/packing";
import { copyTrip } from "@/server/actions/sharing";
import { unseenActivityCount } from "@/server/activity";
import { getSharedTrip } from "@/server/shared-trips";
import { RedirectError } from "./errors";
import { db, expectNotFound, makeTrip, makeUser, signInAs } from "./helpers";

let owner: CurrentUser;
let friend: CurrentUser;
let stranger: CurrentUser;
let f: Awaited<ReturnType<typeof makeTrip>>;

const booking = (title: string): ItemFormInput => ({
  stopId: f.stop.id,
  category: "TRANSPORT",
  title,
  provider: "",
  startDate: "",
  startTime: "",
  endDate: "",
  endTime: "",
  fromPlace: "",
  toPlace: "",
  cost: "20",
  status: "TO_BOOK",
  confirmationCode: "",
  notes: "",
  privateNotes: "",
  links: [],
});

const kinds = async () => (await db.activityEvent.findMany({ where: { tripId: f.trip.id }, orderBy: { createdAt: "asc" } })).map((e) => e.kind);

beforeEach(async () => {
  owner = await makeUser("Maya");
  friend = await makeUser("Ben");
  stranger = await makeUser("Stranger");
  f = await makeTrip(owner.id, "PUBLIC");
  await db.tripMember.create({ data: { tripId: f.trip.id, userId: friend.id } });
});

describe("recording", () => {
  it("records each change with who made it, merging repeated edits of the same thing", async () => {
    signInAs(friend);
    await addStop(f.trip.id, { name: "Porto", region: "", country: "Portugal", countryCode: "PT", placeId: "", lat: 41.15, lng: -8.61, arriveOn: "2027-05-03", departOn: "2027-05-05", notes: "" });
    const r = (await saveItem(f.trip.id, null, booking("Ferry"))) as { ok: true; id: string };
    await saveItem(f.trip.id, r.id, booking("Ferry to Cacilhas"));
    await saveItem(f.trip.id, r.id, booking("Ferry to Cacilhas, 9:30"));
    await setItemStatus(r.id, "BOOKED");
    await deleteItem(r.id);

    expect(await kinds()).toEqual(["STOP_ADDED", "ITEM_ADDED", "ITEM_CHANGED", "ITEM_STATUS", "ITEM_REMOVED"]);
    const changed = await db.activityEvent.findFirstOrThrow({ where: { tripId: f.trip.id, kind: "ITEM_CHANGED" } });
    expect(changed).toMatchObject({ actorId: friend.id, subject: "Ferry to Cacilhas, 9:30" });
    // No confirmation numbers or private notes in the log
    expect(JSON.stringify(await db.activityEvent.findMany({ where: { tripId: f.trip.id } }))).not.toMatch(/privateNotes|confirmationCode/);
  });

  it("logs the shared packing list, never someone's own", async () => {
    signInAs(owner);
    await addPackingItem(f.trip.id, { name: "Secret diary" });
    await addPackingItem(f.trip.id, { name: "First aid kit", shared: true });
    const events = await db.activityEvent.findMany({ where: { tripId: f.trip.id } });
    expect(events.map((e) => e.subject)).toEqual(["First aid kit"]);
  });
});

describe("the feed", () => {
  it("is for the trip's planners only, and opening it clears the 'new' count", async () => {
    signInAs(friend);
    await saveItem(f.trip.id, null, booking("Tram pass"));
    expect(await unseenActivityCount(f.trip.id, owner.id)).toBe(1);
    expect(await unseenActivityCount(f.trip.id, friend.id)).toBe(0); // your own changes aren't news

    signInAs(owner);
    const events = await openActivity(f.trip.id);
    expect(events[0]).toMatchObject({ kind: "ITEM_ADDED", actorName: "Ben", subject: "Tram pass" });
    expect(await unseenActivityCount(f.trip.id, owner.id)).toBe(0);

    signInAs(stranger);
    await expectNotFound(openActivity(f.trip.id));
    signInAs(null);
    await expect(openActivity(f.trip.id)).rejects.toBeInstanceOf(RedirectError);
  });
});

describe("comments", () => {
  it("planners can comment and read; you remove your own, the owner can remove any", async () => {
    signInAs(friend);
    expect(await addComment(f.item.id, "  Is 9:30 too early?  ")).toEqual({ ok: true });
    expect(await addComment(f.item.id, "   ")).toMatchObject({ ok: false });
    expect(await addComment(f.item.id, "x".repeat(1001))).toMatchObject({ ok: false });

    signInAs(owner);
    await addComment(f.item.id, "Fine by me");
    const list = await loadComments(f.item.id);
    expect(list.map((c) => [c.authorName, c.body])).toEqual([
      ["Ben", "Is 9:30 too early?"],
      ["Maya", "Fine by me"],
    ]);
    expect(await kinds()).toEqual(["COMMENTED", "COMMENTED"]);

    // Ben can't remove Maya's comment; the owner can remove Ben's
    signInAs(friend);
    const mayas = list.find((c) => c.authorName === "Maya")!;
    expect(await deleteComment(mayas.id)).toMatchObject({ ok: false });
    signInAs(owner);
    expect(await deleteComment(list[0].id)).toEqual({ ok: true });
    expect(await db.itemComment.count({ where: { itemId: f.item.id } })).toBe(1);
  });

  it("nobody else can read, add or remove them", async () => {
    signInAs(owner);
    await addComment(f.item.id, "Private plans");
    const [c] = await db.itemComment.findMany({ where: { itemId: f.item.id } });

    signInAs(stranger);
    await expectNotFound(loadComments(f.item.id));
    await expectNotFound(addComment(f.item.id, "Hi"));
    await expectNotFound(deleteComment(c.id));
    expect(await db.itemComment.count({ where: { itemId: f.item.id } })).toBe(1);
  });

  it("never shows on the shared page or comes along when the trip is copied", async () => {
    signInAs(owner);
    await addComment(f.item.id, "Secret group chat");

    signInAs(null);
    const shared = await getSharedTrip(f.trip.slug, null);
    expect(shared).toBeTruthy();
    expect(JSON.stringify(shared)).not.toContain("Secret group chat");

    signInAs(stranger);
    const err = await copyTrip(f.trip.id, { startDate: "" }).then(
      () => null,
      (e: unknown) => e,
    );
    const copyId = (err as RedirectError).url.match(/^\/trips\/([^?]+)/)![1];
    expect(await db.itemComment.count({ where: { tripId: copyId } })).toBe(0);
    expect(await db.activityEvent.count({ where: { tripId: copyId } })).toBe(0);
  });
});
