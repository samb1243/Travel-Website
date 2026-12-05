import type { Metadata } from "next";
import { Suspense } from "react";
import { ColorSettings } from "@/components/profile/color-settings";
import { SettingsCard, SettingsPage } from "@/components/settings/settings-page";
import { Skeleton } from "@/components/ui/skeleton";
import { cleanCustomColors } from "@/lib/colors";
import { db } from "@/lib/db";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Colours" };

export default function ColoursPage() {
  return (
    <SettingsPage title="Colours">
      <Suspense fallback={<Skeleton className="h-[36rem] w-full rounded-2xl" />}>
        <Colours />
      </Suspense>
    </SettingsPage>
  );
}

async function Colours() {
  const user = await requireUser("/profile/colours");
  const { colors } = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { colors: true } });
  return (
    <SettingsCard>
      <ColorSettings saved={cleanCustomColors(colors)} />
    </SettingsCard>
  );
}
