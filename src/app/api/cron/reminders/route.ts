import { connection } from "next/server";
import { isLiveSite } from "@/lib/env-check";
import { reportError } from "@/server/alerts";
import { runReminders } from "@/server/reminders";
import { cleanWeatherCache } from "@/server/weather";
import { cleanActivity } from "@/server/activity";
import { runActivityDigests } from "@/server/activity-digest";
import { cleanUnusedUploads } from "@/server/uploads";
import { runWeeklyStats } from "@/server/weekly-stats";

/**
 * GET /api/cron/reminders: the daily run: on Mondays the week's numbers for
 * whoever runs the site, then booking reminders, then the "what's new" emails
 * for trips planned together, then housekeeping (old weather, old activity,
 * photos nothing uses any more). Vercel Cron calls it once a
 * day (vercel.json) with "Authorization: Bearer <CRON_SECRET>". Anyone else
 * is refused. Locally, without CRON_SECRET set, it runs for anyone, so you can
 * trigger it by hand.
 */
export async function GET(request: Request) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (secret) {
    if (request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  } else if (process.env.NODE_ENV === "production") {
    return new Response("CRON_SECRET is not set", { status: 503 });
  }
  // On its own, so a problem here can't hold up people's reminders, or the other way round
  const weeklyStats = await runWeeklyStats().catch(async (e) => {
    console.error("[weekly-stats]", e);
    if (isLiveSite(process.env)) await reportError(e, { where: "/api/cron/reminders", doing: "sending the weekly numbers" });
    return false;
  });
  const reminders = await runReminders();
  const activity = await runActivityDigests();
  await cleanWeatherCache().catch(() => {}); // housekeeping, never fails the run
  await cleanActivity().catch(() => {});
  await cleanUnusedUploads().catch(() => {}); // photos no trip or profile uses any more
  return Response.json({ ...reminders, activityEmails: activity.emails, weeklyStats });
}
