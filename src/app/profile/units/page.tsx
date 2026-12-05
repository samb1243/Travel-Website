import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsCard, SettingsPage } from "@/components/settings/settings-page";
import { UnitsSettings } from "@/components/settings/units-settings";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/db";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Time and units" };

export default function UnitsPage() {
  return (
    <SettingsPage title="Time and units" description="Used on itineraries, the checklist, maps, weather and printouts.">
      <Suspense fallback={<Skeleton className="h-[26rem] w-full rounded-2xl" />}>
        <Units />
      </Suspense>
    </SettingsPage>
  );
}

async function Units() {
  const user = await requireUser("/profile/units");
  const prefs = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { hour12: true, imperialUnits: true } });
  return (
    <SettingsCard>
      <UnitsSettings saved={{ hour12: prefs.hour12, imperial: prefs.imperialUnits }} />
    </SettingsCard>
  );
}
