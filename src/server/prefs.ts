import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { DEFAULT_DISPLAY, type DisplayPrefs } from "@/lib/display";
import { getCurrentUser } from "@/server/session";

/**
 * The signed-in person's settings that change how pages look (colours, times
 * and units). Cached per request: the layout and the page share one lookup.
 * Null when signed out.
 */
export const getUserPrefs = cache(async () => {
  const user = await getCurrentUser();
  if (!user) return null;
  return db.user.findUnique({
    where: { id: user.id },
    select: { colors: true, hour12: true, imperialUnits: true },
  });
});

export async function getDisplayPrefs(): Promise<DisplayPrefs> {
  const prefs = await getUserPrefs();
  return prefs ? { hour12: prefs.hour12, imperial: prefs.imperialUnits } : DEFAULT_DISPLAY;
}
