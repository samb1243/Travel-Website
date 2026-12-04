"use client";

import { useCallback, useId } from "react";

/**
 * Unique element ids for one component instance: ids("title") → "title-r1".
 *
 * Next.js keeps pages you navigated away from in the document, hidden (React
 * <Activity>), so a fixed id like "title" can exist twice: once on the hidden
 * "New trip" page and once in the booking form. A <label for="title"> then
 * points at the hidden one. Ids from here are different in every instance.
 */
export function useIds(): (name: string) => string {
  const base = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return useCallback((name: string) => `${name}-${base}`, [base]);
}
