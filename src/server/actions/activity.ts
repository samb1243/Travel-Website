"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getActivity, type ActivityRow } from "@/server/activity";
import { requireTripEditor } from "@/server/permissions";

// The trip's activity, for its planners: read it, and note that you've seen it.

const id = z.string().min(1).max(40);

/** The latest events, and marks them seen (clears the header's dot) */
export async function openActivity(tripId: string): Promise<ActivityRow[]> {
  const user = await requireTripEditor(id.parse(tripId));
  const events = await getActivity(tripId);
  await db.activitySeen.upsert({
    where: { tripId_userId: { tripId, userId: user.id } },
    create: { tripId, userId: user.id, seenAt: new Date() },
    update: { seenAt: new Date() },
  });
  revalidatePath(`/trips/${tripId}`, "layout");
  return events;
}
