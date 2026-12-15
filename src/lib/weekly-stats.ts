// The Monday email with how the site is doing (src/server/weekly-stats.ts
// counts and sends it): totals only, nothing about anyone in particular.
// Pure (unit-tested).

import { alertRecipient } from "@/lib/alerts";
import { APP_NAME } from "@/lib/brand";
import { addDays, parseDateOnly, toDateOnly } from "@/lib/dates";

type Env = Record<string, string | undefined>;

/** Same inbox as the error alerts; WEEKLY_STATS="off" stops just this email */
export const statsRecipient = (env: Env): string | null =>
  env.WEEKLY_STATS?.trim().toLowerCase() === "off" ? null : alertRecipient(env);

/** On Mondays, the week that has just ended (UTC): from is its Monday, until is today at 00:00. Other days, null. */
export function weekToReport(now: Date): { from: Date; until: Date } | null {
  if (now.getUTCDay() !== 1) return null;
  const until = parseDateOnly(toDateOnly(now));
  return { from: addDays(until, -7), until };
}

export type WeeklyStats = {
  accounts: number;
  newAccounts: number;
  /** New accounts the week before, to compare */
  newAccountsBefore: number;
  accountsWithTrips: number;
  trips: number;
  newTrips: number;
  publicTrips: number;
};

const n = (value: number) => value.toLocaleString("en-GB");
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function weeklyStatsEmail(s: WeeklyStats, from: Date): { subject: string; text: string } {
  return {
    subject: `${APP_NAME} last week: ${n(s.newAccounts)} new ${s.newAccounts === 1 ? "account" : "accounts"}, ${n(s.accounts)} in total`,
    text: [
      `How ${APP_NAME} did from ${date.format(from)} to ${date.format(addDays(from, 6))}.`,
      "",
      "Accounts",
      `  New last week: ${n(s.newAccounts)} (${n(s.newAccountsBefore)} the week before)`,
      `  Total: ${n(s.accounts)}`,
      `  With at least one trip: ${n(s.accountsWithTrips)}`,
      "",
      "Trips",
      `  New last week: ${n(s.newTrips)}`,
      `  Total: ${n(s.trips)}`,
      `  Shared publicly: ${n(s.publicTrips)}`,
      "",
      "Your own account and trips are counted. The example trips and the account that owns them aren't, and neither is anything that has since been deleted.",
      "",
      "Sent every Monday. To stop it, set WEEKLY_STATS to off in Vercel and redeploy.",
    ].join("\n"),
  };
}
