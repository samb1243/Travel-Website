import type { Metadata } from "next";
import { Suspense } from "react";
import { KeyRoundIcon, MailIcon } from "lucide-react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ChangePasswordForm } from "@/components/profile/change-password-form";
import { ProfileForm } from "@/components/profile/profile-form";
import { ColorSettings } from "@/components/profile/color-settings";
import { EmailSwitch } from "@/components/profile/reminder-settings";
import { YourData } from "@/components/profile/your-data";
import { SupportLink } from "@/components/support-link";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/brand";
import { supportLinkFrom } from "@/lib/support";
import { cleanCustomColors } from "@/lib/colors";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/db";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-xl space-y-8">
      <h1 className="font-heading text-3xl font-extrabold tracking-tight">Profile</h1>
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile />
      </Suspense>
    </div>
  );
}

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 space-y-4 rounded-2xl border bg-card p-5 sm:p-6">
      <h2 className="font-heading text-lg font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

async function Profile() {
  const user = await requireUser("/profile");
  const [accounts, prefs, ownedTrips, sharedOwnedTrips] = await Promise.all([
    db.account.findMany({ where: { userId: user.id }, select: { providerId: true } }),
    db.user.findUnique({ where: { id: user.id }, select: { colors: true, emailReminders: true, activityEmails: true } }),
    db.trip.count({ where: { ownerId: user.id } }),
    db.trip.count({ where: { ownerId: user.id, members: { some: {} } } }),
  ]);
  const hasPassword = accounts.some((a) => a.providerId === "credential");
  const hasGoogle = accounts.some((a) => a.providerId === "google");
  const support = supportLinkFrom(process.env);

  return (
    <>
      <Section title="Your details">
        <ProfileForm user={user} />
      </Section>

      <Section title="Colours">
        <ColorSettings saved={cleanCustomColors(prefs?.colors)} />
      </Section>

      <Section title="Emails">
        <EmailSwitch kind="reminders" on={prefs?.emailReminders ?? true} />
        <div className="border-t pt-4">
          <EmailSwitch kind="activity" on={prefs?.activityEmails ?? true} />
        </div>
      </Section>

      <Section title="Sign-in methods">
        <ul className="space-y-2 text-sm">
          {hasPassword ? (
            <li className="flex items-center gap-2">
              <KeyRoundIcon className="size-4 text-muted-foreground" aria-hidden /> Email and password
            </li>
          ) : null}
          {hasGoogle ? (
            <li className="flex items-center gap-2">
              <MailIcon className="size-4 text-muted-foreground" aria-hidden /> Google
            </li>
          ) : null}
        </ul>
        {hasPassword ? (
          <div className="border-t pt-4">
            <ChangePasswordForm />
          </div>
        ) : null}
      </Section>

      {support ? (
        <Section id="support" title={`Support ${APP_NAME}`}>
          <p className="text-sm text-muted-foreground">
            {APP_NAME} is free and doesn&apos;t track you for ads. If it helped plan your trip, you can chip in towards running it. Tips
            are optional, go through {support.via}, and don&apos;t change what you get.
          </p>
          <Button asChild variant="outline" className="h-11">
            <SupportLink link={support}>Leave a tip</SupportLink>
          </Button>
        </Section>
      ) : null}

      <Section id="your-data" title="Your data">
        <YourData email={user.email} ownedTrips={ownedTrips} sharedOwnedTrips={sharedOwnedTrips} />
      </Section>

      <SignOutButton size="lg" className="h-12 w-full text-base" />
    </>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-8" aria-hidden>
      <Skeleton className="h-96 w-full rounded-2xl" />
      <Skeleton className="h-40 w-full rounded-2xl" />
    </div>
  );
}
