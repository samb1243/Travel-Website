"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/server/session";
import { EMAIL_SETTING, parseEmailKind, verifyUnsubscribe } from "@/server/unsubscribe";

/** Profile → Emails: booking reminder emails on or off, for yourself. */
export async function setEmailReminders(on: boolean): Promise<{ ok: true }> {
  const user = await requireUser();
  await db.user.update({ where: { id: user.id }, data: { emailReminders: z.boolean().parse(on) } });
  revalidatePath("/profile", "layout");
  return { ok: true };
}

/** Profile → Emails: the daily email of what the others changed, on or off, for yourself. */
export async function setActivityEmails(on: boolean): Promise<{ ok: true }> {
  const user = await requireUser();
  await db.user.update({ where: { id: user.id }, data: { activityEmails: z.boolean().parse(on) } });
  revalidatePath("/profile", "layout");
  return { ok: true };
}

/** From the link in an email: no login needed, the link is signed for one account and one kind of email. */
export async function unsubscribeFromEmail(userId: string, token: string, kind?: string): Promise<{ ok: boolean }> {
  const k = parseEmailKind(kind);
  if (!verifyUnsubscribe(userId, token, k)) return { ok: false };
  await db.user.updateMany({ where: { id: userId }, data: { [EMAIL_SETTING[k]]: false } });
  return { ok: true };
}
