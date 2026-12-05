import type { Metadata } from "next";
import { Suspense } from "react";
import { YourData } from "@/components/profile/your-data";
import { SettingsCard, SettingsPage } from "@/components/settings/settings-page";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/db";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Download or delete" };

export default function DataPage() {
  return (
    <SettingsPage title="Download or delete" description="Your data is yours: take a copy any time, or delete your account.">
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
        <Data />
      </Suspense>
    </SettingsPage>
  );
}

async function Data() {
  const user = await requireUser("/profile/data");
  const [ownedTrips, sharedOwnedTrips] = await Promise.all([
    db.trip.count({ where: { ownerId: user.id } }),
    db.trip.count({ where: { ownerId: user.id, members: { some: {} } } }),
  ]);
  return (
    <SettingsCard>
      <YourData email={user.email} ownedTrips={ownedTrips} sharedOwnedTrips={sharedOwnedTrips} />
    </SettingsCard>
  );
}
