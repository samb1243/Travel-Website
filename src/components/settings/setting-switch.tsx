"use client";

import { cn } from "@/lib/utils";
import { useIds } from "@/lib/use-ids";

/** An on/off setting with a label and what it does */
export function SettingSwitch({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint?: React.ReactNode;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  const ids = useIds();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-1">
        <p id={ids("label")} className="font-semibold">
          {label}
        </p>
        {hint ? (
          <p id={ids("hint")} className="text-sm text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={ids("label")}
        aria-describedby={hint ? ids("hint") : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 border-transparent transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
          checked ? "bg-primary" : "bg-input",
        )}
      >
        <span
          aria-hidden
          className={cn("inline-block size-7 rounded-full bg-background shadow transition-transform", checked ? "translate-x-6" : "translate-x-0")}
        />
      </button>
    </div>
  );
}
