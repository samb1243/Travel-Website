"use client";

import { useState, useTransition, type FormEvent } from "react";
import { APP_NAME } from "@/lib/brand";
import { Field, FormError, FormSuccess, SubmitButton } from "@/components/auth/form-bits";
import { requestEmailChange } from "@/server/actions/settings";

/** Settings → Email and password: change the email you log in with, confirmed from the new inbox */
export function ChangeEmailForm({ email }: { email: string }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const r = await requestEmailChange(value);
      if (!r.ok) return setError(r.message);
      setSent(r.message ?? "Check your new inbox for a link.");
      setValue("");
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <p className="text-sm">
        You log in with <span className="font-semibold break-all">{email}</span>. Emails from {APP_NAME} go there too.
      </p>
      <Field
        id="newEmail"
        name="newEmail"
        type="email"
        label="New email address"
        autoComplete="email"
        inputMode="email"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        hint="We'll send a link there. Your email changes once you open it."
      />
      <FormError message={error} />
      <FormSuccess message={sent} />
      <SubmitButton pending={pending} variant="secondary">
        Send confirmation link
      </SubmitButton>
    </form>
  );
}
