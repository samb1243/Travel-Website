"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COUNTRY_CODES, countryName } from "@/lib/entry";
import { flagEmoji } from "@/lib/format";
import { useIds } from "@/lib/use-ids";
import { setPassportCountry } from "@/server/actions/entry";

const NONE = "none";
const COUNTRIES = [...COUNTRY_CODES].map((c) => ({ code: c, name: countryName(c) })).sort((a, b) => a.name.localeCompare(b.name));

/** Settings → Edit profile: the passport you travel on. Saves as soon as it's picked. */
export function PassportSetting({ saved }: { saved: string | null }) {
  const ids = useIds();
  const [passport, setPassport] = useOptimistic(saved);
  const [, start] = useTransition();

  function change(value: string) {
    const next = value === NONE ? null : value;
    start(async () => {
      setPassport(next);
      const r = await setPassportCountry(next);
      if (r.ok) toast.success(next ? `Passport country: ${countryName(next)}` : "Passport country removed");
      else toast.error(r.message);
    });
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={ids("passport")}>Passport you travel on</Label>
      <Select value={passport ?? NONE} onValueChange={change}>
        <SelectTrigger id={ids("passport")} aria-describedby={ids("passport-hint")} className="w-full text-base data-[size=default]:h-12 md:text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-80">
          <SelectItem value={NONE} className="min-h-10">
            Not set
          </SelectItem>
          {COUNTRIES.map((c) => (
            <SelectItem key={c.code} value={c.code} className="min-h-10">
              <span aria-hidden>{flagEmoji(c.code)}</span> {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p id={ids("passport-hint")} className="text-sm text-muted-foreground">
        Used on each trip&apos;s Entry checklist, to link to your government&apos;s travel advice. Only you see it.
      </p>
    </div>
  );
}
