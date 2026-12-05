import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsCard, SettingsPage } from "@/components/settings/settings-page";
import { DefaultVisibilitySetting, ShowNameSetting } from "@/components/settings/trip-privacy-settings";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/db";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Trip privacy" };

export default function TripPrivacyPage() {
  return (
    <SettingsPage
      title="Trip privacy"
      description="Booking references, private notes, documents and spending are never shown to anyone outside the trip, whatever you pick here."
    >
      <Suspense fallback={<Skeleton className="h-[30rem] w-full rounded-2xl" />}>
        <TripPrivacy />
      </Suspense>
    </SettingsPage>
  );
}

async function TripPrivacy() {
  const user = await requireUser("/profile/privacy");
  const prefs = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { defaultVisibility: true, showNamePublicly: true } });
  return (
    <>
      <SettingsCard>
        <DefaultVisibilitySetting saved={prefs.defaultVisibility} />
      </SettingsCard>
      <SettingsCard>
        <ShowNameSetting saved={prefs.showNamePublicly} name={user.name} image={user.image} />
      </SettingsCard>
    </>
  );
}
