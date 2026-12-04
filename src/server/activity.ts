import "server-only";
import type { ActivityKind } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { ACTIVITY_SHOWN, MERGE_WITHIN_MS, MERGING_KINDS, type ActivityDetail } from "@/lib/activity";

// Recording and reading "who changed what". Recording never fails an action:
// if it can't be written, the change still stands and a warning is logged.

export type ActivityInput = {
  tripId: string;
  actorId: string;
  kind: ActivityKind;
  subjectId?: string | null;
  subject?: string | null;
  detail?: ActivityDetail | null;
};

export async function logActivity(e: ActivityInput): Promise<void> {
  try {
    const detail = (e.detail ?? undefined) as Prisma.InputJsonValue | undefined;
    if (MERGING_KINDS.includes(e.kind)) {
      const recent = await db.activityEvent.findFirst({
        where: {
          tripId: e.tripId,
          actorId: e.actorId,
          kind: e.kind,
          subjectId: e.subjectId ?? null,
          createdAt: { gte: new Date(Date.now() - MERGE_WITHIN_MS) },
        },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      });
      if (recent) {
        await db.activityEvent.update({ where: { id: recent.id }, data: { subject: e.subject ?? null, detail, createdAt: new Date() } });
        return;
      }
    }
    await db.activityEvent.create({
      data: { tripId: e.tripId, actorId: e.actorId, kind: e.kind, subjectId: e.subjectId ?? null, subject: e.subject ?? null, detail },
    });
  } catch (err) {
    console.warn("[activity] not recorded:", err instanceof Error ? err.message : err);
  }
}

export type ActivityRow = {
  id: string;
  kind: ActivityKind;
  actorId: string | null;
  actorName: string | null;
  subject: string | null;
  detail: ActivityDetail | null;
  createdAt: string;
};

/** The latest events, newest first. For the trip's planners only (callers check). */
export async function getActivity(tripId: string): Promise<ActivityRow[]> {
  const rows = await db.activityEvent.findMany({
    where: { tripId },
    orderBy: { createdAt: "desc" },
    take: ACTIVITY_SHOWN,
    select: { id: true, kind: true, actorId: true, actor: { select: { name: true } }, subject: true, detail: true, createdAt: true },
  });
  return rows.map(({ actor, createdAt, detail, ...r }) => ({
    ...r,
    actorName: actor?.name ?? null,
    detail: (detail as ActivityDetail | null) ?? null,
    createdAt: createdAt.toISOString(),
  }));
}

/** How many events by other people the viewer hasn't seen, for the header's dot */
export async function unseenActivityCount(tripId: string, viewerId: string): Promise<number> {
  const seen = await db.activitySeen.findUnique({ where: { tripId_userId: { tripId, userId: viewerId } }, select: { seenAt: true } });
  return db.activityEvent.count({
    where: { tripId, actorId: { not: viewerId }, ...(seen ? { createdAt: { gt: seen.seenAt } } : {}) },
  });
}

/** Daily job: events older than a year go */
export async function cleanActivity(now = new Date()) {
  await db.activityEvent.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - 366 * 24 * 60 * 60 * 1000) } } });
}
