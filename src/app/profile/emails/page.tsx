import type { Metadata } from "next";
import { Suspense } from "react";
import { EmailSwitch } from "@/components/profile/reminder-settings";
import { SettingsCard, SettingsPage } from "@/components/settings/settings-page";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/db";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Emails" };

export default function EmailsPage() {
  return (
    <SettingsPage title="Emails" description="Password resets and confirmations always come through. These you can switch off.">
      <Suspense fallback={<Skeleton className="h-56 w-full rounded-2xl" />}>
        <Emails />
      </Suspense>
    </SettingsPage>
  );
}

async function Emails() {
  const user = await requireUser("/profile/emails");
  const prefs = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { emailReminders: true, activityEmails: true } });
  return (
    <SettingsCard>
      <EmailSwitch kind="reminders" on={prefs.emailReminders} />
      <div className="border-t pt-4">
        <EmailSwitch kind="activity" on={prefs.activityEmails} />
      </div>
    </SettingsCard>
  );
}
