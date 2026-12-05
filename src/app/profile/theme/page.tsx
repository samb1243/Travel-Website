import type { Metadata } from "next";
import { SettingsCard, SettingsPage } from "@/components/settings/settings-page";
import { ThemeSettings } from "@/components/settings/theme-settings";

export const metadata: Metadata = { title: "Light or dark" };

export default function ThemePage() {
  return (
    <SettingsPage title="Light or dark">
      <SettingsCard>
        <ThemeSettings />
      </SettingsCard>
    </SettingsPage>
  );
}
