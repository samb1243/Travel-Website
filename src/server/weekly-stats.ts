import "server-only";
import { EXAMPLES_EMAIL } from "@/lib/brand";
import { addDays } from "@/lib/dates";
import { db } from "@/lib/db";
import { statsRecipient, weeklyStatsEmail, weekToReport, type WeeklyStats } from "@/lib/weekly-stats";
import { sendEmail } from "@/server/email";
import { rateLimit } from "@/server/rate-limit";

// Run by the daily job (src/app/api/cron/reminders), which only has something
// to send on Mondays.

export async function countWeek(from: Date, until: Date): Promise<WeeklyStats> {
  const user = { email: { not: EXAMPLES_EMAIL } };
  const trip = { owner: user, createdAt: { lt: until } };
  const [accounts, newAccounts, newAccountsBefore, accountsWithTrips, trips, newTrips, publicTrips] = await Promise.all([
    db.user.count({ where: { ...user, createdAt: { lt: until } } }),
    db.user.count({ where: { ...user, createdAt: { gte: from, lt: until } } }),
    db.user.count({ where: { ...user, createdAt: { gte: addDays(from, -7), lt: from } } }),
    db.user.count({ where: { ...user, createdAt: { lt: until }, trips: { some: { createdAt: { lt: until } } } } }),
    db.trip.count({ where: trip }),
    db.trip.count({ where: { ...trip, createdAt: { gte: from, lt: until } } }),
    db.trip.count({ where: { ...trip, visibility: "PUBLIC" } }),
  ]);
  return { accounts, newAccounts, newAccountsBefore, accountsWithTrips, trips, newTrips, publicTrips };
}

/** Emails last week's numbers if it's Monday, once however often the job runs. Says whether it did. */
export async function runWeeklyStats(now = new Date()): Promise<boolean> {
  const to = statsRecipient(process.env);
  const week = weekToReport(now);
  if (!to || !week) return false;
  const stats = await countWeek(week.from, week.until);
  if (!(await rateLimit(`weekly-stats:${week.until.toISOString().slice(0, 10)}`, 1, 24 * 60 * 60_000))) return false;
  await sendEmail({ to, ...weeklyStatsEmail(stats, week.from) });
  return true;
}
