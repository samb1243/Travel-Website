"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { setActivityEmails, setEmailReminders } from "@/server/actions/reminders";
import { useIds } from "@/lib/use-ids";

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

/** Profile: one kind of email on or off. Saves as soon as it's switched. */
export function EmailSwitch({ kind, on }: { kind: keyof typeof KINDS; on: boolean }) {
  const ids = useIds();
  const meta = KINDS[kind];
  const [shown, setShown] = useOptimistic(on);
  const [, start] = useTransition();

  const toggle = () =>
    start(async () => {
      const next = !shown;
      setShown(next);
      try {
        await meta.save(next);
        toast.success(`${meta.label} ${next ? "on" : "off"}`);
      } catch {
        toast.error("Couldn't save that. Try again.");
      }
    });

  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-1">
        <p id={ids("label")} className="font-semibold">
          {meta.label}
        </p>
        <p id={ids("hint")} className="text-sm text-muted-foreground">
          {meta.hint}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={shown}
        aria-labelledby={ids("label")}
        aria-describedby={ids("hint")}
        onClick={toggle}
        className={cn(
          "relative mt-0.5 inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 border-transparent transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          shown ? "bg-primary" : "bg-input",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "inline-block size-7 rounded-full bg-background shadow transition-transform",
            shown ? "translate-x-6" : "translate-x-0",
          )}
        />
      </button>
    </div>
  );
}
