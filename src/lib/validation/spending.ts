import { z } from "zod";
import { CURRENCY_CODES } from "@/lib/currencies";
import { SPEND_CATEGORIES } from "@/lib/spending";
import { optionalDate } from "./common";

const id = z.string().min(1).max(40);

/**
 * "4.50", "4,50" (decimal comma), "1,250" or "1 250.80" → a positive amount.
 * A comma followed by one or two digits at the end is read as the decimal point.
 */
export const spendAmount = z
  .union([z.string(), z.number()])
  .transform((v) => {
    const s = String(v).trim().replace(/\s/g, "");
    return /^\d+,\d{1,2}$/.test(s) ? s.replace(",", ".") : s.replace(/,/g, "");
  })
  .refine((v) => /^\d{1,9}(\.\d{1,2})?$/.test(v), "Enter an amount like 4.50")
  .transform(Number)
  .refine((n) => n > 0, "Enter an amount")
  .refine((n) => n <= 1_000_000, "That's too much for one entry");

export const expenseSchema = z.object({
  amount: spendAmount,
  // Checked against the list, but typed as a plain string so the browser's form state fits
  currency: z.string().refine((c) => (CURRENCY_CODES as readonly string[]).includes(c), "Pick a currency"),
  category: z.enum(SPEND_CATEGORIES).default("OTHER"),
  note: z
    .string()
    .trim()
    .max(80, "Keep it under 80 characters")
    .transform((v) => v.replace(/[\u0000-\u001f\u007f]+/g, " ") || null)
    .default(""),
  spentOn: optionalDate.refine((d) => d !== null && d.getUTCFullYear() >= 2000 && d.getUTCFullYear() <= 2100, "Pick a date"),
  /** Trips planned together; null = the person adding it */
  paidById: id.nullable().default(null),
  /** Empty = everyone on the trip */
  splitWith: z
    .array(id)
    .max(50)
    .default([])
    .transform((ids) => [...new Set(ids)]),
});

/** Adding: the browser's own id for the entry, so sending it twice (after being offline) adds it once */
export const newExpenseSchema = expenseSchema.extend({ clientId: z.uuid("Try again") });

export type ExpenseInput = z.input<typeof expenseSchema>;
export type NewExpenseInput = z.input<typeof newExpenseSchema>;
