"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { MAX_EXPENSES, SPEND_META } from "@/lib/spending";
import { formatMoney } from "@/lib/money";
import { fieldErrors } from "@/lib/validation/common";
import { expenseSchema, newExpenseSchema, type ExpenseInput, type NewExpenseInput } from "@/lib/validation/spending";
import { requireTripEditor } from "@/server/permissions";
import { tripPeopleIds } from "@/server/people";
import { requireUser, type CurrentUser } from "@/server/session";
import { logActivity } from "@/server/activity";

// Spending on the trip. Any of the trip's planners can add, change and remove
// entries (like bookings); who paid and who shares it must be people on the trip.

type Result = { ok: true } | { ok: false; message: string; errors?: Record<string, string> };

const id = z.string().min(1).max(40);
const revalidate = (tripId: string) => revalidatePath(`/trips/${tripId}/budget`);

async function checkPeople(tripId: string, paidById: string | null, splitWith: string[]): Promise<Result | null> {
  if (!paidById && !splitWith.length) return null;
  const people = await tripPeopleIds(tripId);
  if (paidById && !people.has(paidById)) return { ok: false, message: "Pick someone on this trip.", errors: { paidById: "Pick someone on this trip" } };
  if (splitWith.some((p) => !people.has(p))) return { ok: false, message: "Only people on this trip can share it.", errors: { splitWith: "Only people on this trip" } };
  return null;
}

/**
 * Adds an entry. Sending the same entry again (same clientId, e.g. retried
 * after being offline) succeeds without adding it twice.
 */
export async function addExpense(tripId: string, input: NewExpenseInput): Promise<Result> {
  const user = await requireTripEditor(id.parse(tripId));
  const parsed = newExpenseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the highlighted fields.", errors: fieldErrors(parsed.error) };
  const { clientId, paidById, splitWith, ...data } = parsed.data;

  const already = await db.expense.findUnique({ where: { tripId_clientId: { tripId, clientId } }, select: { id: true } });
  if (already) return { ok: true };
  const wrong = await checkPeople(tripId, paidById, splitWith);
  if (wrong) return wrong;
  if ((await db.expense.count({ where: { tripId } })) >= MAX_EXPENSES) {
    return { ok: false, message: `A trip can have up to ${MAX_EXPENSES} spending entries.` };
  }

  const { count } = await db.expense.createMany({
    data: [{ tripId, clientId, ...data, spentOn: data.spentOn!, paidById: paidById ?? user.id, splitWith, createdById: user.id }],
    skipDuplicates: true, // two sends at once: the second is ignored
  });
  if (count) {
    await logActivity({
      tripId,
      actorId: user.id,
      kind: "SPENDING_ADDED",
      subject: data.note ?? SPEND_META[data.category].label,
      detail: { amount: formatMoney(data.amount, data.currency) },
    });
  }
  revalidate(tripId);
  return { ok: true };
}

export async function updateExpense(expenseId: string, input: ExpenseInput): Promise<Result> {
  const { tripId, user } = await requireExpense(expenseId);
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the highlighted fields.", errors: fieldErrors(parsed.error) };
  const { paidById, splitWith, ...data } = parsed.data;
  const wrong = await checkPeople(tripId, paidById, splitWith);
  if (wrong) return wrong;
  await db.expense.update({ where: { id: expenseId }, data: { ...data, spentOn: data.spentOn!, paidById, splitWith } });
  await logActivity({ tripId, actorId: user.id, kind: "SPENDING_CHANGED", subjectId: expenseId, subject: data.note ?? SPEND_META[data.category].label });
  revalidate(tripId);
  return { ok: true };
}

export async function deleteExpense(expenseId: string): Promise<Result> {
  const { tripId, user } = await requireExpense(expenseId);
  const gone = await db.expense.delete({ where: { id: expenseId }, select: { note: true, category: true } });
  await logActivity({ tripId, actorId: user.id, kind: "SPENDING_REMOVED", subjectId: expenseId, subject: gone.note ?? SPEND_META[gone.category].label });
  revalidate(tripId);
  return { ok: true };
}

async function requireExpense(expenseId: string): Promise<{ tripId: string; user: CurrentUser }> {
  await requireUser(); // signed out: to the login page first, like every action
  const found = await db.expense.findUnique({ where: { id: id.parse(expenseId) }, select: { tripId: true } });
  // Same answer for "doesn't exist" and "not your trip"
  if (!found) notFound();
  const user = await requireTripEditor(found.tripId);
  return { tripId: found.tripId, user };
}
