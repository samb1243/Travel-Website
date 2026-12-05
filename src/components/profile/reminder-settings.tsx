"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { setActivityEmails, setEmailReminders } from "@/server/actions/reminders";
import { SettingSwitch } from "@/components/settings/setting-switch";

const KINDS = {
  reminders: {
    label: "Reminder emails",
    hint: "An email when something still to book is 2 weeks and 3 days away, and the day before a trip starts.",
    save: setEmailReminders,
  },
  activity: {
    label: "Group updates",
    hint: "On trips you plan with others: at most one email a day with what they changed or commented, leaving out what you've already seen.",
    save: setActivityEmails,
  },
} as const;

/** Settings → Emails: one kind of email on or off. Saves as soon as it's switched. */
export function EmailSwitch({ kind, on }: { kind: keyof typeof KINDS; on: boolean }) {
  const meta = KINDS[kind];
  const [shown, setShown] = useOptimistic(on);
  const [, start] = useTransition();

  const toggle = (next: boolean) =>
    start(async () => {
      setShown(next);
      try {
        await meta.save(next);
        toast.success(`${meta.label} ${next ? "on" : "off"}`);
      } catch {
        toast.error("Couldn't save that. Try again.");
      }
    });

  return <SettingSwitch label={meta.label} hint={meta.hint} checked={shown} onChange={toggle} />;
}
