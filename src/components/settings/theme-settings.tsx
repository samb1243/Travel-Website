"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { ChoiceList } from "@/components/settings/choice-list";
import { THEME_LABELS } from "@/components/settings/theme-value";
import { useTheme, type Theme } from "@/components/theme";

/** Settings → Light or dark. Kept on this device, so a phone and a laptop can differ. */
export function ThemeSettings() {
  const { theme, setTheme } = useTheme();
  return (
    <ChoiceList<Theme>
      legend="Colour scheme"
      hint="Saved on this device only."
      value={theme}
      onChange={setTheme}
      options={[
        { value: "light", label: THEME_LABELS.light, icon: SunIcon },
        { value: "dark", label: THEME_LABELS.dark, icon: MoonIcon },
        { value: "system", label: THEME_LABELS.system, icon: MonitorIcon, description: "Switches with your phone or computer's own setting" },
      ]}
    />
  );
}
