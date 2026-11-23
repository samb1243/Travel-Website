import "server-only";
import { db } from "@/lib/db";
import type { PackingCategory } from "@/generated/prisma/enums";
import { readSavedPackingList } from "@/lib/validation/packing";

// Read side of packing lists. Only ever for someone planning the trip (the
// Checklist page checks that first): their own list, plus the group's shared one.

export type PackingEntry = {
  id: string;
  name: string;
  category: PackingCategory;
  quantity: number;
  packed: boolean;
  /** Shared things: who's bringing it */
  bringerId: string | null;
};

export type PackingData = {
  mine: PackingEntry[];
  shared: PackingEntry[];
  /** How many things are on the list you saved, 0 if none */
  savedCount: number;
};

const select = { id: true, name: true, category: true, quantity: true, packed: true, bringerId: true } as const;

export async function getPackingList(tripId: string, userId: string): Promise<PackingData> {
  const [mine, shared, user] = await Promise.all([
    db.packingItem.findMany({ where: { tripId, ownerId: userId }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], select }),
    db.packingItem.findMany({ where: { tripId, ownerId: null }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], select }),
    db.user.findUnique({ where: { id: userId }, select: { packingList: true } }),
  ]);
  return { mine, shared, savedCount: readSavedPackingList(user?.packingList).length };
}
