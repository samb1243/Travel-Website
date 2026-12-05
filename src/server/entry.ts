import "server-only";
import { db } from "@/lib/db";
import { ENTRY_CHECK_KEYS, type EntryCheckKey } from "@/lib/entry";

// Read side of entry notes: your own checklist and notes per country on a
// trip, and your passport country. Only ever your own (callers check access).

export type EntryData = {
  passportCountry: string | null;
  /** By country code */
  entries: Record<string, { done: EntryCheckKey[]; notes: string | null }>;
};

export async function getEntryData(tripId: string, userId: string): Promise<EntryData> {
  const [user, rows] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { passportCountry: true } }),
    db.countryEntry.findMany({ where: { tripId, userId }, select: { countryCode: true, done: true, notes: true } }),
  ]);
  return {
    passportCountry: user?.passportCountry ?? null,
    entries: Object.fromEntries(
      rows.map((r) => [r.countryCode, { done: r.done.filter((d): d is EntryCheckKey => (ENTRY_CHECK_KEYS as string[]).includes(d)), notes: r.notes }]),
    ),
  };
}
