"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { rateLimit } from "@/server/rate-limit";
import { requireUser } from "@/server/session";

export type DeleteAccountResult = { ok: true } | { ok: false; message: string };

/**
 * Deletes the signed-in person's account for good (Profile → Download or delete). They
 * confirm by typing their email address. Trips they own go with it, including
 * for the people they plan with; their comments are deleted; bookings and
 * spending they added to other people's trips stay, no longer linked to them
 * (the database's ON DELETE rules do the rest: see prisma/schema.prisma).
 */
export async function deleteAccount(confirmEmail: unknown): Promise<DeleteAccountResult> {
  const user = await requireUser();
  if (!(await rateLimit(`delete-account:${user.id}`, 5, 10 * 60_000))) {
    return { ok: false, message: "Too many attempts. Wait a few minutes and try again." };
  }
  if (typeof confirmEmail !== "string" || confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
    return { ok: false, message: "Type your email address exactly as shown to confirm." };
  }

  // Log out first, so this browser's session cookie is cleared too
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch {
    // The session goes with the account below anyway
  }
  await db.$transaction([
    db.itemComment.deleteMany({ where: { authorId: user.id } }),
    db.user.delete({ where: { id: user.id } }),
  ]);
  return { ok: true };
}
