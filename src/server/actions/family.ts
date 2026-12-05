"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireTripEditor } from "@/server/permissions";
import type { ActionResult } from "@/server/actions/builder";

// Family links: a private read-only itinerary for people at home. Each person
// planning the trip has their own, and only they can make, reset or turn off theirs.

const id = z.string().min(1).max(40);
const newToken = () => randomBytes(24).toString("base64url");

/** Your family link for this trip, making one if needed. */
export async function getFamilyLink(tripId: string): Promise<ActionResult & { token?: string }> {
  const user = await requireTripEditor(id.parse(tripId));
  const existing = await db.familyLink.findFirst({ where: { tripId, userId: user.id, revokedAt: null }, select: { token: true } });
  if (existing) return { ok: true, token: existing.token };
  const link = await db.familyLink.create({ data: { tripId, userId: user.id, token: newToken() }, select: { token: true } });
  revalidatePath(`/trips/${tripId}`, "layout");
  return { ok: true, token: link.token };
}

/** Replaces your link: the old one stops working at once. */
export async function resetFamilyLink(tripId: string): Promise<ActionResult & { token?: string }> {
  const user = await requireTripEditor(id.parse(tripId));
  const link = await db.$transaction(async (tx) => {
    await tx.familyLink.updateMany({ where: { tripId, userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    return tx.familyLink.create({ data: { tripId, userId: user.id, token: newToken() }, select: { token: true } });
  });
  revalidatePath(`/trips/${tripId}`, "layout");
  return { ok: true, token: link.token };
}

/** Turns your link off. */
export async function turnOffFamilyLink(tripId: string): Promise<ActionResult> {
  const user = await requireTripEditor(id.parse(tripId));
  await db.familyLink.updateMany({ where: { tripId, userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
  revalidatePath(`/trips/${tripId}`, "layout");
  return { ok: true };
}
