"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/brand";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, FormError } from "./form-bits";
import { GoogleIcon } from "./google-icon";

export function GoogleButton({ next }: { next: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setPending(true);
    setError(null);
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: next });
    // On success the browser navigates to Google, so we only get here on failure.
    if (error) {
      setError(authErrorMessage(error));
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="h-12 w-full text-base"
        onClick={onClick}
        disabled={pending}
      >
        <GoogleIcon />
        Continue with Google
      </Button>
      {/* A new account made with Google agrees to the terms here (there's no form to tick) */}
      <p className="text-center text-xs text-muted-foreground">
        New to {APP_NAME}? Continuing with Google means you agree to the{" "}
        <Link href="/terms" target="_blank" className="underline underline-offset-2">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" target="_blank" className="underline underline-offset-2">
          privacy policy
        </Link>
        .
      </p>
      <FormError message={error} />
    </div>
  );
}
