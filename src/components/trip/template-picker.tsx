"use client";

import { useState, useTransition, type FormEvent } from "react";
import { CopyPlusIcon } from "lucide-react";
import { Field, FormError, SubmitButton } from "@/components/auth/form-bits";
import { ResponsiveSheet } from "@/components/builder/responsive-sheet";
import { Button } from "@/components/ui/button";
import { formatDateRange, plural } from "@/lib/format";
import { useIds } from "@/lib/use-ids";
import { cn } from "@/lib/utils";
import { copyTrip } from "@/server/actions/sharing";

export type TemplateTrip = {
  id: string;
  title: string;
  startDate: string | null;
  endDate: string | null;
  stopCount: number;
  stopNames: string[];
  sharedBy: string | null;
};

/**
 * New trip page: start from one of your trips instead of an empty one. Same
 * stops, bookings and packing list, moved to new dates, all back to "To book".
 */
export function TemplatePicker({ trips }: { trips: TemplateTrip[] }) {
  const ids = useIds();
  const [open, setOpen] = useState(false);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const picked = trips.find((t) => t.id === pickedId) ?? null;
  const [title, setTitle] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function pick(t: TemplateTrip) {
    setPickedId(t.id);
    setTitle(t.title);
    setErrors({});
    setMessage(null);
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!picked) return;
    const startDate = String(new FormData(e.currentTarget).get("startDate") ?? "");
    start(async () => {
      // On success the action opens the new trip
      const r = await copyTrip(picked.id, { startDate, title });
      if (!r.ok) {
        setErrors(r.errors ?? {});
        setMessage(r.message ?? null);
      }
    });
  }

  if (!trips.length) return null;
  const dates = (t: TemplateTrip) =>
    formatDateRange(t.startDate ? new Date(t.startDate) : null, t.endDate ? new Date(t.endDate) : null) ?? "No dates";

  return (
    <>
      <div className="flex flex-col gap-3 rounded-2xl border border-dashed p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">Done a trip like this before?</span> Start from it: same stops, bookings and
          packing list, on new dates.
        </p>
        <Button type="button" variant="outline" className="h-11 shrink-0" onClick={() => setOpen(true)}>
          <CopyPlusIcon aria-hidden /> Start from a trip
        </Button>
      </div>

      <ResponsiveSheet
        open={open}
        onOpenChange={setOpen}
        title="Start from one of your trips"
        description="Everything is set back to To book. Confirmation numbers, private notes, spending and comments stay behind."
      >
        <form onSubmit={submit} className="space-y-5">
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Which trip?</legend>
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {trips.map((t) => (
                <li key={t.id}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border p-3 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                      pickedId === t.id ? "border-primary bg-primary/10" : "hover:bg-accent",
                    )}
                  >
                    <input type="radio" name="trip" className="mt-1 accent-primary" checked={pickedId === t.id} onChange={() => pick(t)} />
                    <span className="min-w-0">
                      <span className="block font-semibold">{t.title}</span>
                      <span className="block text-sm text-muted-foreground">
                        {dates(t)} · {plural(t.stopCount, "stop")}
                        {t.sharedBy ? ` · shared by ${t.sharedBy}` : ""}
                      </span>
                      {t.stopNames.length ? <span className="block truncate text-sm text-muted-foreground">{t.stopNames.join(" → ")}</span> : null}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>

          {picked ? (
            <>
              <Field id={ids("name")} label="Name for the new trip" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} error={errors.title} />
              <Field
                id={ids("start")}
                name="startDate"
                type="date"
                label="When do you want to go? (optional)"
                hint={picked.startDate ? "Every date moves to match. Leave it empty to keep the same dates." : undefined}
                error={errors.startDate}
              />
            </>
          ) : null}

          <FormError message={message} />
          <SubmitButton pending={pending} disabled={!picked || pending}>
            Create trip
          </SubmitButton>
        </form>
      </ResponsiveSheet>
    </>
  );
}
