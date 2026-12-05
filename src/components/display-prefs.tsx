"use client";

import { useEffect, useSyncExternalStore } from "react";
import { cleanDisplayPrefs, DEFAULT_DISPLAY, type DisplayPrefs } from "@/lib/display";

// The signed-in person's time and unit choices (Settings → Time and units),
// for every component that shows a time, distance or temperature. The server
// sends them with each page (DisplayPrefsSync, in the root layout); a copy is
// kept in this browser so the next page shows them from the start.

const STORAGE_KEY = "display-prefs";
const listeners = new Set<() => void>();
let current: DisplayPrefs | null = null;

function read(): DisplayPrefs {
  if (current) return current;
  try {
    current = cleanDisplayPrefs(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"));
  } catch {
    current = DEFAULT_DISPLAY;
  }
  return current;
}

/** Switches every time and unit on the page at once (Settings uses this as soon as you pick) */
export function setDisplayPrefs(prefs: DisplayPrefs) {
  const next = cleanDisplayPrefs(prefs);
  const before = read();
  if (before.hour12 === next.hour12 && before.imperial === next.imperial) return;
  current = next;
  try {
    if (next.hour12 || next.imperial) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked: the choice still arrives with each page
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDisplayPrefs(): DisplayPrefs {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_DISPLAY);
}

/** Rendered by the root layout with the signed-in person's choices (defaults when signed out) */
export function DisplayPrefsSync({ prefs }: { prefs: DisplayPrefs }) {
  useEffect(() => setDisplayPrefs(prefs), [prefs.hour12, prefs.imperial]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
