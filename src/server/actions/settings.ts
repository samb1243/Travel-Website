"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { db } from "@/lib/db";
import { emailSchema } from "@/lib/validation/auth";
import { sendEmail } from "@/server/email";
import { rateLimit } from "@/server/rate-limit";
import { getSession, requireUser } from "@/server/session";

// Settings that are only about you. Like every server action these are public
// endpoints: each one checks who's calling and validates what it's given.

type Result = { ok: true; message?: string } | { ok: false; message: string };

const visibility = z.enum(["PRIVATE", "UNLISTED", "PUBLIC"]);

/** Settings → Trip privacy: who can see the trips you create, to start with */
export async function setDefaultVisibility(value: string): Promise<Result> {
  const user = await requireUser();
  const parsed = visibility.safeParse(value);
  if (!parsed.success) return { ok: false, message: "Pick who can see new trips." };
  await db.user.update({ where: { id: user.id }, data: { defaultVisibility: parsed.data } });
  revalidatePath("/profile", "layout");
  return { ok: true };
}

/** Settings → Trip privacy: your name and photo, or "A Wayfold traveller", on trips others can see */
export async function setShowNamePublicly(on: boolean): Promise<Result> {
  const user = await requireUser();
  await db.user.update({ where: { id: user.id }, data: { showNamePublicly: z.boolean().parse(on) } });
  revalidatePath("/profile", "layout");
  revalidatePath("/explore");
  revalidatePath("/t/[slug]", "page");
  return { ok: true };
}

const displayInput = z.object({ hour12: z.boolean(), imperial: z.boolean() });

/** Settings → Time and units */
export async function saveDisplayPrefs(input: unknown): Promise<Result> {
  const user = await requireUser();
  const parsed = displayInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Pick how times and distances are shown." };
  await db.user.update({
    where: { id: user.id },
    data: { hour12: parsed.data.hour12, imperialUnits: parsed.data.imperial },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

const sessionId = z.string().min(1).max(100);

/** Settings → Signed-in devices: log out one device. Only your own, and not this one (use Log out). */
export async function signOutDevice(id: string): Promise<Result> {
  const user = await requireUser();
  const parsed = sessionId.safeParse(id);
  if (!parsed.success) return { ok: false, message: "That device isn't signed in any more." };
  const current = (await getSession())?.session.id;
  if (parsed.data === current) return { ok: false, message: "To log out of this device, use Log out." };
  // Scoped to your own sessions: someone else's id matches nothing
  const { count } = await db.session.deleteMany({ where: { id: parsed.data, userId: user.id } });
  revalidatePath("/profile/devices");
  return count ? { ok: true, message: "Logged out of that device" } : { ok: false, message: "That device isn't signed in any more." };
}

/** Settings → Signed-in devices: log out everywhere except here */
export async function signOutOtherDevices(): Promise<Result> {
  const user = await requireUser();
  const current = (await getSession())?.session.id;
  if (!current) return { ok: false, message: "Log in again, then try that." };
  const { count } = await db.session.deleteMany({ where: { userId: user.id, id: { not: current } } });
  revalidatePath("/profile/devices");
  return { ok: true, message: count ? `Logged out of ${count === 1 ? "1 other device" : `${count} other devices`}` : "No other devices were signed in" };
}

/**
 * Settings → Email and password: sends a link to the new address; the email
 * changes only once it's opened (Better Auth checks the link). The old
 * address hears about it, in case it wasn't you. Says the same whether or not
 * the new address already has an account, so it can't be used to find out.
 */
export async function requestEmailChange(newEmail: unknown): Promise<Result> {
  const user = await requireUser();
  const parsed = emailSchema.safeParse(typeof newEmail === "string" ? newEmail.trim() : newEmail);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Enter a valid email address" };
  if (parsed.data === user.email.toLowerCase()) return { ok: false, message: "That's already your email address." };
  if (!(await rateLimit(`change-email:${user.id}`, 3, 60 * 60_000))) {
    return { ok: false, message: "That's a few tries in a row. Wait an hour, then try again." };
  }

  try {
    await auth.api.changeEmail({
      headers: await headers(),
      body: { newEmail: parsed.data, callbackURL: "/profile/sign-in?email=changed" },
    });
  } catch {
    return { ok: false, message: "Couldn't send the link. Try again." };
  }
  await sendEmail({
    to: user.email,
    subject: `Your ${APP_NAME} email address is changing`,
    text: `Hi ${user.name},\n\nSomeone signed in to your ${APP_NAME} account asked to change its email address to ${parsed.data}. It changes only once the link sent there is opened.\n\nIf this wasn't you, change your password and log out of other devices in Settings straight away.`,
  });
  return { ok: true, message: `Check ${parsed.data} for a link to confirm it. It works for 1 hour.` };
}
