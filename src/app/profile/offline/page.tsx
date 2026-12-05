import type { Metadata } from "next";
import { OfflineSettings } from "@/components/settings/offline-settings";
import { SettingsCard, SettingsPage } from "@/components/settings/settings-page";

export const metadata: Metadata = { title: "Trips on this device" };

export default function OfflineSettingsPage() {
  return (
    <SettingsPage title="Trips on this device" description="Trips saved here open without a connection, for when you're on the road.">
      <SettingsCard>
        <OfflineSettings />
      </SettingsCard>
    </SettingsPage>
  );
}
