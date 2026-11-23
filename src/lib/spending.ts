// Spending on the trip: categories, daily totals and how much is left to
// spend per day. Pure functions on whole cents (unit-tested).

import type { SpendCategory } from "@/generated/prisma/enums";
import { daysBetween, parseDateOnly } from "@/lib/dates";
import { fromCents, toCents } from "@/lib/money";

export const SPEND_CATEGORIES = ["FOOD", "TRANSPORT", "ACTIVITIES", "SHOPPING", "STAY", "OTHER"] as const satisfies readonly SpendCategory[];

export const SPEND_META: Record<SpendCategory, { label: string; emoji: string }> = {
  FOOD: { label: "Food & drink", emoji: "🍜" },
  TRANSPORT: { label: "Getting around", emoji: "🚕" },
  ACTIVITIES: { label: "Things to do", emoji: "🎟️" },
  SHOPPING: { label: "Shopping", emoji: "🛍️" },
  STAY: { label: "Places to stay", emoji: "🛏️" },
  OTHER: { label: "Other", emoji: "🧾" },
};

/** Per trip */
export const MAX_EXPENSES = 2000;

type SpendLike = { amountInTripCurrency: number | null; category: SpendCategory; spentOn: string };

export type SpendingSummary<T> = {
  /** In the trip's currency */
  total: number;
  /** Newest day first, entries newest first as given */
  days: { date: string; total: number; entries: T[] }[];
  /** Biggest first */
  byCategory: { category: SpendCategory; total: number; share: number }[];
  /** Average per day over the days so far (from the first spend or the trip's start, to today or its end) */
  perDay: number | null;
  /**
   * With a budget: what's left for spending after the planned bookings and
   * what's been spent, and that per remaining trip day (today included).
   */
  left: { amount: number; days: number | null; perDay: number | null } | null;
};

export function summariseSpending<T extends SpendLike>(
  entries: T[],
  opts: { today: string; startDate: string | null; endDate: string | null; budget: number | null; planned: number },
): SpendingSummary<T> {
  const cents = (e: T) => toCents(e.amountInTripCurrency);
  const totalCents = entries.reduce((s, e) => s + cents(e), 0);

  const byDate = new Map<string, T[]>();
  for (const e of entries) byDate.set(e.spentOn, [...(byDate.get(e.spentOn) ?? []), e]);
  const days = [...byDate]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([date, list]) => ({ date, total: fromCents(list.reduce((s, e) => s + cents(e), 0)), entries: list }));

  const catCents = new Map<SpendCategory, number>();
  for (const e of entries) catCents.set(e.category, (catCents.get(e.category) ?? 0) + cents(e));
  const byCategory = [...catCents]
    .filter(([, c]) => c > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([category, c]) => ({ category, total: fromCents(c), share: totalCents > 0 ? c / totalCents : 0 }));

  // Days so far: from the trip's start (or the first spend) to today (or the trip's end, if over)
  let perDay: number | null = null;
  if (entries.length) {
    const first = opts.startDate ?? days[days.length - 1].date;
    const last = opts.endDate && opts.endDate < opts.today ? opts.endDate : opts.today;
    const span = daysBetween(parseDateOnly(first), parseDateOnly(last)) + 1;
    if (span >= 1) perDay = fromCents(Math.round(totalCents / span));
  }

  let left: SpendingSummary<T>["left"] = null;
  if (opts.budget !== null && opts.budget > 0) {
    const leftCents = toCents(opts.budget) - toCents(opts.planned) - totalCents;
    // Trip days still to come, today included; none before the trip has dates or after it ends
    let daysLeft: number | null = null;
    if (opts.endDate && opts.today <= opts.endDate) {
      const from = opts.startDate && opts.startDate > opts.today ? opts.startDate : opts.today;
      daysLeft = daysBetween(parseDateOnly(from), parseDateOnly(opts.endDate)) + 1;
    }
    left = {
      amount: fromCents(leftCents),
      days: daysLeft,
      perDay: daysLeft && leftCents > 0 ? fromCents(Math.floor(leftCents / daysLeft)) : null,
    };
  }

  return { total: fromCents(totalCents), days, byCategory, perDay, left };
}

/** A date for a new entry: today during the trip, its first day before it, its last day after it */
export function defaultSpendDate(today: string, startDate: string | null, endDate: string | null): string {
  if (startDate && today < startDate) return startDate;
  if (endDate && today > endDate) return endDate;
  return today;
}
