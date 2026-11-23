import "server-only";
import { db } from "@/lib/db";
import { convertAmount } from "@/lib/convert";
import { toDateOnly } from "@/lib/dates";
import type { SpendCategory } from "@/generated/prisma/enums";
import { getRates } from "@/server/rates";

// Read side of spending on the trip. Only for the trip's planners (callers check).

export type ExpenseRow = {
  id: string;
  clientId: string;
  amount: number;
  currency: string;
  /** Converted with today's rates; null if the rate isn't known */
  amountInTripCurrency: number | null;
  category: SpendCategory;
  note: string | null;
  /** "YYYY-MM-DD" */
  spentOn: string;
  paidById: string | null;
  splitWith: string[];
  createdById: string | null;
};

export async function getTripSpending(tripId: string, tripCurrency: string): Promise<ExpenseRow[]> {
  const rows = await db.expense.findMany({
    where: { tripId },
    orderBy: [{ spentOn: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      clientId: true,
      amount: true,
      currency: true,
      category: true,
      note: true,
      spentOn: true,
      paidById: true,
      splitWith: true,
      createdById: true,
    },
  });
  const rates = rows.some((r) => r.currency !== tripCurrency) ? (await getRates()).table : null;
  return rows.map((r) => ({
    ...r,
    amount: Number(r.amount),
    amountInTripCurrency: r.currency === tripCurrency ? Number(r.amount) : rates ? convertAmount(r.amount, r.currency, tripCurrency, rates) : null,
    spentOn: toDateOnly(r.spentOn),
  }));
}
