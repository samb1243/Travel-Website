"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { ENTRY_CHECK_KEYS, isCountryCode, MAX_ENTRY_NOTES } from "@/lib/entry";
import { requireTripEditor } from "@/server/permissions";
import { requireUser } from "@/server/session";

// Entry notes: your own checklist and notes for a country on a trip you plan,
// and your passport country. Both personal: nobody else sees or changes them.

const id = z.string().min(1).max(40);
const country = z
  .string()
  .transform((v) => v.toUpperCase())
  .refine(isCountryCode, "Pick a country");

const entryInput = z.object({
  done: z.array(z.enum(ENTRY_CHECK_KEYS)).max(ENTRY_CHECK_KEYS.length).transform((v) => [...new Set(v)]),
  notes: z
    .string()
    .max(MAX_ENTRY_NOTES, `Keep notes under ${MAX_ENTRY_NOTES} characters`)
    .transform((v) => v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]+/g, "").trim() || null),
});

export async function saveCountryEntry(
  tripId: string,
  countryCode: string,
  input: z.input<typeof entryInput>,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const user = await requireTripEditor(id.parse(tripId));
  const code = country.safeParse(countryCode);
  if (!code.success) return { ok: false, message: "Pick a country." };
  // Only countries the trip actually goes to
  const onTrip = await db.stop.findFirst({ where: { tripId, countryCode: { equals: code.data, mode: "insensitive" } }, select: { id: true } });
  if (!onTrip) return { ok: false, message: "That country isn't on this trip." };
  const parsed = entryInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check your notes." };

  await db.countryEntry.upsert({
    where: { tripId_userId_countryCode: { tripId, userId: user.id, countryCode: code.data } },
    create: { tripId, userId: user.id, countryCode: code.data, ...parsed.data },
    update: parsed.data,
  });
  revalidatePath(`/trips/${tripId}/checklist`);
  return { ok: true };
}

/** Profile → Edit profile, and the entry view: the passport you travel on (null = not saying) */
export async function setPassportCountry(code: string | null): Promise<{ ok: true } | { ok: false; message: string }> {
  const user = await requireUser();
  const parsed = code === null || code === "" ? { success: true as const, data: null } : country.safeParse(code);
  if (!parsed.success) return { ok: false, message: "Pick a country." };
  await db.user.update({ where: { id: user.id }, data: { passportCountry: parsed.data } });
  revalidatePath("/profile", "layout");
  revalidatePath("/trips", "layout");
  return { ok: true };
}
