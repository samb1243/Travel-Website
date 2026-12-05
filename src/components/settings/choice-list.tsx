"use client";

import { CheckIcon, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIds } from "@/lib/use-ids";

export type Choice<T extends string> = { value: T; label: string; description?: string; icon?: LucideIcon };

/** Pick one of a few options, as big tappable rows (radio buttons underneath) */
export function ChoiceList<T extends string>({
  legend,
  hint,
  options,
  value,
  onChange,
  disabled,
}: {
  legend: string;
  hint?: string;
  options: Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const ids = useIds();
  return (
    <fieldset className="min-w-0 space-y-2" disabled={disabled} aria-describedby={hint ? ids("hint") : undefined}>
      <legend className="mb-2 font-semibold">{legend}</legend>
      {hint ? (
        <p id={ids("hint")} className="-mt-1 mb-3 text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {options.map((o) => {
        const active = o.value === value;
        const Icon = o.icon;
        return (
          <label
            key={o.value}
            className={cn(
              "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              active ? "border-primary bg-primary/5" : "bg-background hover:bg-accent/50",
            )}
          >
            <input type="radio" name={ids("choice")} value={o.value} checked={active} onChange={() => onChange(o.value)} className="sr-only" />
            {Icon ? (
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", active ? "bg-primary text-primary-foreground" : "bg-muted")}>
                <Icon className="size-4" aria-hidden />
              </span>
            ) : null}
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{o.label}</span>
              {o.description ? <span className="block text-sm text-muted-foreground">{o.description}</span> : null}
            </span>
            {active ? <CheckIcon className="size-5 shrink-0 text-primary" aria-hidden /> : null}
          </label>
        );
      })}
    </fieldset>
  );
}
