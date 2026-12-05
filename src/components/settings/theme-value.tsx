"use client";

import { useTheme } from "@/components/theme";

export const THEME_LABELS = { light: "Light", dark: "Dark", system: "Same as device" } as const;

/** What "Light or dark" is set to on this device (the choice is kept in the browser) */
export function ThemeValue() {
  const { theme } = useTheme();
  return <>{THEME_LABELS[theme]}</>;
}
