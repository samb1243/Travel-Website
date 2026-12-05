"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { useIds } from "@/lib/use-ids";
import { fieldErrors, signUpSchema } from "@/lib/validation/auth";
import { Field, FormError, PasswordField, SubmitButton, authErrorMessage } from "./form-bits";

export function SignupForm({ next }: { next: string }) {
  const router = useRouter();
  const ids = useIds();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const parsed = signUpSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});

    setPending(true);
    const { error } = await authClient.signUp.email(parsed.data);
    if (error) {
      setPending(false);
      return setFormError(authErrorMessage(error));
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field id="name" name="name" label="Your name" autoComplete="name" error={errors.name} />
      <Field id="email" name="email" type="email" label="Email" autoComplete="email" inputMode="email" error={errors.email} />
      <PasswordField
        id="password"
        name="password"
        label="Password"
        autoComplete="new-password"
        hint="At least 8 characters"
        error={errors.password}
      />
      <div className="space-y-1">
        <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1 text-sm">
          <input
            id={ids("terms")}
            type="checkbox"
            name="acceptTerms"
            aria-invalid={errors.acceptTerms ? true : undefined}
            aria-describedby={errors.acceptTerms ? ids("terms-error") : undefined}
            className="mt-0.5 size-5 shrink-0 accent-primary"
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" target="_blank" className="font-medium underline underline-offset-2">
              terms of use
            </Link>{" "}
            and{" "}
            <Link href="/privacy" target="_blank" className="font-medium underline underline-offset-2">
              privacy policy
            </Link>
            .
          </span>
        </label>
        {errors.acceptTerms ? (
          <p id={ids("terms-error")} className="text-sm text-destructive">
            {errors.acceptTerms}
          </p>
        ) : null}
      </div>
      <FormError message={formError} />
      <SubmitButton pending={pending}>Create account</SubmitButton>
    </form>
  );
}
