import type { Metadata } from "next";
import { Suspense } from "react";
import { DeviceList } from "@/components/settings/device-list";
import { SettingsPage } from "@/components/settings/settings-page";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/db";
import { describeDevice, lastActiveLabel } from "@/lib/devices";
import { formatDate } from "@/lib/format";
import { getSession, requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Signed-in devices" };

export default function DevicesPage() {
  return (
    <SettingsPage
      title="Signed-in devices"
      description="Everywhere you're logged in. If you don't recognise one, log it out and change your password."
    >
      <Suspense fallback={<Skeleton className="h-48 w-full rounded-2xl" />}>
        <Devices />
      </Suspense>
    </SettingsPage>
  );
}

async function Devices() {
  const user = await requireUser("/profile/devices");
  const [session, rows] = await Promise.all([
    getSession(),
    // Never the session tokens: only what's needed to name each device
    db.session.findMany({
      where: { userId: user.id, expiresAt: { gt: new Date() } },
      orderBy: { updatedAt: "desc" },
      select: { id: true, userAgent: true, createdAt: true, updatedAt: true },
    }),
  ]);
  const now = new Date();
  const devices = rows
    .map((r) => ({
      id: r.id,
      ...describeDevice(r.userAgent),
      current: r.id === session?.session.id,
      signedIn: formatDate(r.createdAt),
      active: lastActiveLabel(r.updatedAt, now),
    }))
    .sort((a, b) => Number(b.current) - Number(a.current));
  return <DeviceList devices={devices} />;
}
