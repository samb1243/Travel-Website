import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileForm } from "@/components/profile/profile-form";
import { PassportSetting } from "@/components/settings/passport-setting";
import { SettingsCard, SettingsPage } from "@/components/settings/settings-page";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/db";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Edit profile" };

export default function DetailsPage() {
  return (
    <SettingsPage title="Edit profile" description="Your name and photo show on trips you share and plan with others.">
      <Suspense fallback={<Skeleton className="h-[32rem] w-full rounded-2xl" />}>
        <Details />
      </Suspense>
    </SettingsPage>
  );
}

async function Details() {
  const user = await requireUser("/profile/details");
  const { passportCountry } = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passportCountry: true } });
  return (
    <>
      <SettingsCard>
        <ProfileForm user={user} />
      </SettingsCard>
      <SettingsCard title="Travel documents">
        <PassportSetting saved={passportCountry} />
      </SettingsCard>
    </>
  );
}
