import type { Metadata } from "next";
import { Suspense } from "react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { SettingsList } from "@/components/settings/settings-list";
import { settingsGroups } from "@/components/settings/settings-links";
import { ThemeValue } from "@/components/settings/theme-value";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/user-avatar";
import { cleanCustomColors } from "@/lib/colors";
import { db } from "@/lib/db";
import { feedbackFormFrom } from "@/lib/feedback";
import { plural } from "@/lib/format";
import { supportLinkFrom } from "@/lib/support";
import { VISIBILITY_META } from "@/lib/trip-types";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Profile" };

const joined = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <h1 className="font-heading text-3xl font-extrabold tracking-tight">Profile</h1>
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile />
      </Suspense>
    </div>
  );
}

async function Profile() {
  const user = await requireUser("/profile");
  const [prefs, devices, trips] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        createdAt: true,
        colors: true,
        emailReminders: true,
        activityEmails: true,
        defaultVisibility: true,
        hour12: true,
        imperialUnits: true,
      },
    }),
    db.session.count({ where: { userId: user.id, expiresAt: { gt: new Date() } } }),
    db.trip.count({ where: { OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }] } }),
  ]);
  const emails = [prefs.emailReminders, prefs.activityEmails];

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4 rounded-2xl border bg-card p-5">
        <UserAvatar name={user.name} image={user.image} className="size-16 text-lg" />
        <div className="min-w-0">
          <p className="truncate font-heading text-xl font-extrabold">{user.name}</p>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          <p className="text-sm text-muted-foreground">
            Joined {joined.format(prefs.createdAt)}, {plural(trips, "trip")}
          </p>
        </div>
      </div>

      <SettingsList
        groups={settingsGroups(supportLinkFrom(process.env), feedbackFormFrom(process.env) !== null)}
        variant="full"
        values={{
          devices: devices > 1 ? plural(devices, "device") : "Just this one",
          emails: emails.every(Boolean) ? "On" : emails.some(Boolean) ? "Some on" : "Off",
          privacy: `New trips ${VISIBILITY_META[prefs.defaultVisibility].label.toLowerCase()}`,
          theme: <ThemeValue />,
          colours: Object.keys(cleanCustomColors(prefs.colors)).length ? "Your own" : "Standard",
          units: `${prefs.hour12 ? "12-hour" : "24-hour"}, ${prefs.imperialUnits ? "miles" : "km"}`,
        }}
      />

      <SignOutButton size="lg" className="h-12 w-full text-base" />
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-8" aria-hidden>
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}
