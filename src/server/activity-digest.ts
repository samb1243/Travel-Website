import "server-only";
import { db } from "@/lib/db";
import { toDateOnly } from "@/lib/dates";
import type { ActivityDetail } from "@/lib/activity";
import { activityDigestEmail } from "@/lib/activity-email";
import { sendEmail } from "@/server/email";
import { siteUrl, unsubscribeHeaders, unsubscribeUrls } from "@/server/unsubscribe";

// The daily "what's new" email (run by the daily job, src/app/api/cron/reminders):
// for each trip planned together, each planner who hasn't switched it off gets
// one email with what the others changed since their last email, leaving out
// anything they've already seen in the Activity panel. Claimed in ReminderLog
// first, so overlapping runs can't send it twice in a day.

/** Changes older than this aren't news any more (e.g. after a long gap between runs) */
const LOOKBACK_MS = 48 * 60 * 60 * 1000;

export async function runActivityDigests(now = new Date()): Promise<{ emails: number }> {
  const floor = new Date(now.getTime() - LOOKBACK_MS);
  const trips = await db.trip.findMany({
    where: { members: { some: {} }, activity: { some: { createdAt: { gt: floor, lte: now } } } },
    select: {
      id: true,
      title: true,
      owner: { select: { id: true, name: true, email: true, activityEmails: true } },
      members: { select: { user: { select: { id: true, name: true, email: true, activityEmails: true } } } },
    },
  });

  let emails = 0;
  for (const trip of trips) {
    const people = [trip.owner, ...trip.members.map((m) => m.user)].filter((p) => p.activityEmails);
    if (!people.length) continue;
    const [digests, seen] = await Promise.all([
      db.activityDigest.findMany({ where: { tripId: trip.id, userId: { in: people.map((p) => p.id) } } }),
      db.activitySeen.findMany({ where: { tripId: trip.id, userId: { in: people.map((p) => p.id) } } }),
    ]);

    for (const person of people) {
      const since = new Date(
        Math.max(
          floor.getTime(),
          digests.find((d) => d.userId === person.id)?.sentUpTo.getTime() ?? 0,
          seen.find((s) => s.userId === person.id)?.seenAt.getTime() ?? 0,
        ),
      );
      const events = await db.activityEvent.findMany({
        where: { tripId: trip.id, actorId: { not: person.id }, createdAt: { gt: since, lte: now } },
        orderBy: { createdAt: "asc" },
        select: { kind: true, subject: true, detail: true, actor: { select: { name: true } } },
      });
      if (!events.length) continue;

      // Once a day per trip and person, however often the job runs
      const { count } = await db.reminderLog.createMany({
        data: [{ userId: person.id, key: `activity:${trip.id}:${toDateOnly(now)}`, sentAt: now }],
        skipDuplicates: true,
      });
      if (!count) continue;
      await db.activityDigest.upsert({
        where: { tripId_userId: { tripId: trip.id, userId: person.id } },
        create: { tripId: trip.id, userId: person.id, sentUpTo: now },
        update: { sentUpTo: now },
      });

      const mail = activityDigestEmail({
        name: person.name,
        tripTitle: trip.title,
        tripUrl: `${siteUrl()}/trips/${trip.id}`,
        unsubscribeUrl: unsubscribeUrls(person.id, "activity").page,
        events: events.map((e) => ({ kind: e.kind, subject: e.subject, detail: e.detail as ActivityDetail | null, actorName: e.actor?.name ?? null })),
      });
      await sendEmail({ to: person.email, ...mail, headers: unsubscribeHeaders(person.id, "activity") });
      emails++;
    }
  }
  return { emails };
}
