import type { Metadata } from "next";
import { Suspense } from "react";
import { KeyRoundIcon } from "lucide-react";
import { FormError, FormSuccess } from "@/components/auth/form-bits";
import { GoogleIcon } from "@/components/auth/google-icon";
import { ChangePasswordForm } from "@/components/profile/change-password-form";
import { ChangeEmailForm } from "@/components/settings/change-email-form";
import { SettingsCard, SettingsPage } from "@/components/settings/settings-page";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/db";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Email and password" };

// After the link in the confirmation email, Better Auth comes back here with
// ?email=changed, or ?error=… if the link was old or already used.
const LINK_ERRORS: Record<string, string> = {
  TOKEN_EXPIRED: "That link has expired. Ask for a new one below.",
  INVALID_TOKEN: "That link doesn't work any more. Ask for a new one below.",
  INVALID_USER: "That link is for a different account. Log out, then open it again.",
  USER_NOT_FOUND: "That link doesn't work any more. Ask for a new one below.",
};

export default function SignInSettingsPage({ searchParams }: PageProps<"/profile/sign-in">) {
  return (
    <SettingsPage title="Email and password">
      <Suspense fallback={<Skeleton className="h-[36rem] w-full rounded-2xl" />}>
        <SignInSettings searchParams={searchParams} />
      </Suspense>
    </SettingsPage>
  );
}

async function SignInSettings({ searchParams }: Pick<PageProps<"/profile/sign-in">, "searchParams">) {
  const user = await requireUser("/profile/sign-in");
  const [query, accounts] = await Promise.all([
    searchParams,
    db.account.findMany({ where: { userId: user.id }, select: { providerId: true } }),
  ]);
  const hasPassword = accounts.some((a) => a.providerId === "credential");
  const hasGoogle = accounts.some((a) => a.providerId === "google");
  const error = typeof query.error === "string" ? (LINK_ERRORS[query.error] ?? LINK_ERRORS.INVALID_TOKEN) : null;
  const changed = query.email === "changed" && !error;

  return (
    <>
      {changed ? <FormSuccess message={`Done: you now log in with ${user.email}.`} /> : null}
      <FormError message={error} />

      <SettingsCard title="Email address">
        <ChangeEmailForm email={user.email} />
      </SettingsCard>

      <SettingsCard title="How you log in">
        <ul className="space-y-2 text-sm">
          {hasPassword ? (
            <li className="flex items-center gap-2">
              <KeyRoundIcon className="size-4 text-muted-foreground" aria-hidden /> Email and password
            </li>
          ) : null}
          {hasGoogle ? (
            <li className="flex items-center gap-2">
              <GoogleIcon className="size-4" /> Google
            </li>
          ) : null}
        </ul>
        {hasPassword ? (
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold">Change password</h3>
            <ChangePasswordForm />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            You log in with Google, so there&apos;s no password here. To add one, log out and use &ldquo;Forgot password&rdquo; with
            your email address.
          </p>
        )}
      </SettingsCard>
    </>
  );
}
