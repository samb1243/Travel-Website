"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { guessPackingCategory, MAX_PACKING_ITEMS, MAX_SAVED_PACKING_ITEMS, mergeLines, nightsAway, packingKey, suggestedPackingList, type PackingLine } from "@/lib/packing";
import { toDateOnly } from "@/lib/dates";
import { packingAddSchema, packingUpdateSchema, readSavedPackingList, type PackingAddInput, type PackingUpdateInput } from "@/lib/validation/packing";
import { requireTripEditor } from "@/server/permissions";
import { tripPeopleIds } from "@/server/people";
import { requireUser, type CurrentUser } from "@/server/session";
import { logActivity } from "@/server/activity";

// Packing lists. Each planner's own list is theirs alone: nobody else can see,
// tick or change it, even on a trip planned together. The group's shared list
// can be changed by anyone planning the trip.

type Result = { ok: true } | { ok: false; message: string; errors?: Record<string, string> };

const id = z.string().min(1).max(40);
const revalidate = (tripId: string) => revalidatePath(`/trips/${tripId}/checklist`);

/** The line, if the caller may change it: a planner of its trip, and its owner if it's on someone's own list. */
async function requirePackingItem(itemId: string): Promise<{ user: CurrentUser; tripId: string; ownerId: string | null }> {
  const user = await requireUser(); // signed out: to the login page first, like every action
  const item = await db.packingItem.findUnique({ where: { id: id.parse(itemId) }, select: { tripId: true, ownerId: true } });
  // Same answer for "doesn't exist", "not your trip" and "someone else's list"
  if (!item || (item.ownerId !== null && item.ownerId !== user.id)) notFound();
  await requireTripEditor(item.tripId);
  return { user, tripId: item.tripId, ownerId: item.ownerId };
}

async function roomLeft(tripId: string, ownerId: string | null) {
  return MAX_PACKING_ITEMS - (await db.packingItem.count({ where: { tripId, ownerId } }));
}

/** Adds lines you don't have yet (by name) to your own list */
async function addToMyList(tripId: string, userId: string, lines: PackingLine[]): Promise<number> {
  const have = await db.packingItem.findMany({ where: { tripId, ownerId: userId }, select: { name: true } });
  const known = new Set(have.map((h) => packingKey(h.name)));
  const fresh = mergeLines(lines).filter((l) => !known.has(packingKey(l.name)));
  const room = MAX_PACKING_ITEMS - have.length;
  const adding = fresh.slice(0, Math.max(0, room));
  if (adding.length) {
    await db.packingItem.createMany({ data: adding.map((l) => ({ tripId, ownerId: userId, name: l.name, category: l.category, quantity: l.quantity })) });
  }
  return adding.length;
}

/** Fills your list from the suggestions for this trip, or from the list you saved. */
export async function startPackingList(tripId: string, source: "suggested" | "saved"): Promise<{ ok: true; added: number } | { ok: false; message: string }> {
  const user = await requireTripEditor(id.parse(tripId));
  const from = z.enum(["suggested", "saved"]).parse(source);
  let lines: PackingLine[];
  if (from === "saved") {
    const me = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { packingList: true } });
    lines = readSavedPackingList(me.packingList);
    if (!lines.length) return { ok: false, message: "You haven't saved a list yet." };
  } else {
    const trip = await db.trip.findUniqueOrThrow({ where: { id: tripId }, select: { types: true, startDate: true, endDate: true } });
    const nights = nightsAway(trip.startDate && toDateOnly(trip.startDate), trip.endDate && toDateOnly(trip.endDate));
    lines = suggestedPackingList(trip.types, nights);
  }
  const added = await addToMyList(tripId, user.id, lines);
  revalidate(tripId);
  return { ok: true, added };
}

export async function addPackingItem(tripId: string, input: PackingAddInput): Promise<Result> {
  const user = await requireTripEditor(id.parse(tripId));
  const parsed = packingAddSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check what you typed." };
  const { name, quantity, shared } = parsed.data;
  const ownerId = shared ? null : user.id;
  if ((await roomLeft(tripId, ownerId)) <= 0) return { ok: false, message: `A packing list can have up to ${MAX_PACKING_ITEMS} things.` };
  const created = await db.packingItem.create({
    data: { tripId, ownerId, name, quantity, category: parsed.data.category ?? guessPackingCategory(name) },
    select: { id: true },
  });
  // Only the shared list: your own list is nobody else's business
  if (shared) await logActivity({ tripId, actorId: user.id, kind: "PACKING_SHARED", subjectId: created.id, subject: name });
  revalidate(tripId);
  return { ok: true };
}

export async function updatePackingItem(itemId: string, input: PackingUpdateInput): Promise<Result> {
  const { tripId, ownerId, user } = await requirePackingItem(itemId);
  const parsed = packingUpdateSchema.safeParse(input);
  if (!parsed.success) {
    const errors = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]));
    return { ok: false, message: "Check the highlighted fields.", errors };
  }
  const { name, category, quantity, bringerId } = parsed.data;
  // Only shared things have someone bringing them, and it has to be someone on the trip
  if (bringerId && (ownerId !== null || !(await tripPeopleIds(tripId)).has(bringerId))) {
    return { ok: false, message: "Pick someone on this trip.", errors: { bringerId: "Pick someone on this trip" } };
  }
  const before = await db.packingItem.findUniqueOrThrow({ where: { id: itemId }, select: { bringerId: true } });
  await db.packingItem.update({ where: { id: itemId }, data: { name, category, quantity, bringerId: ownerId === null ? bringerId : null } });
  if (ownerId === null && before.bringerId !== bringerId) {
    const bringer = bringerId ? await db.user.findUnique({ where: { id: bringerId }, select: { name: true } }) : null;
    await logActivity({
      tripId,
      actorId: user.id,
      kind: "PACKING_BRINGING",
      subjectId: itemId,
      subject: name,
      detail: { bringer: bringer ? bringer.name.split(" ")[0] : null },
    });
  }
  revalidate(tripId);
  return { ok: true };
}

export async function setPacked(itemId: string, packed: boolean): Promise<Result> {
  const { tripId } = await requirePackingItem(itemId);
  await db.packingItem.update({ where: { id: itemId }, data: { packed: z.boolean().parse(packed) } });
  revalidate(tripId);
  return { ok: true };
}

export async function deletePackingItem(itemId: string): Promise<Result> {
  const { tripId } = await requirePackingItem(itemId);
  await db.packingItem.delete({ where: { id: itemId } });
  revalidate(tripId);
  return { ok: true };
}

/** For the way home: unticks your own list and the shared things you're bringing. */
export async function unpackAll(tripId: string): Promise<{ ok: true; count: number }> {
  const user = await requireTripEditor(id.parse(tripId));
  const { count } = await db.packingItem.updateMany({
    where: { tripId, packed: true, OR: [{ ownerId: user.id }, { ownerId: null, bringerId: user.id }] },
    data: { packed: false },
  });
  revalidate(tripId);
  return { ok: true, count };
}

/** Saves your own list on this trip (names, categories, quantities) to start the next trip from. */
export async function savePackingList(tripId: string): Promise<Result> {
  const user = await requireTripEditor(id.parse(tripId));
  const lines = await db.packingItem.findMany({
    where: { tripId, ownerId: user.id },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { name: true, category: true, quantity: true },
  });
  if (!lines.length) return { ok: false, message: "Add some things to your list first." };
  await db.user.update({ where: { id: user.id }, data: { packingList: mergeLines(lines).slice(0, MAX_SAVED_PACKING_ITEMS) } });
  revalidate(tripId);
  return { ok: true };
}
