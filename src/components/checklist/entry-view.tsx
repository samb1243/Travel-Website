"use client";

import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { CheckIcon, ExternalLinkIcon, InfoIcon, MapPinnedIcon } from "lucide-react";
import { PartnerChip, PartnerNote } from "@/components/partner-link";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { adviceFor, COUNTRY_CODES, countryName, ENTRY_CHECKS, MAX_ENTRY_NOTES, type EntryCheckKey } from "@/lib/entry";
import { flagEmoji } from "@/lib/format";
import type { PartnerLink } from "@/lib/partners";
import { useIds } from "@/lib/use-ids";
import { cn } from "@/lib/utils";
import { saveCountryEntry, setPassportCountry } from "@/server/actions/entry";
import type { EntryData } from "@/server/entry";

const NONE = "none";

/**
 * The Checklist's entry view: for each country on the trip, a link to your own
 * government's official travel advice, a checklist and your notes. Tripster
 * never says what the rules are; only you see this.
 */
export function EntryView({
  tripId,
  countries,
  data,
  esimLinks = {},
}: {
  tripId: string;
  countries: { code: string; name: string }[];
  data: EntryData;
  /** Partner eSIM links by country code, if an eSIM partner is set up */
  esimLinks?: Record<string, PartnerLink>;
}) {
  const ids = useIds();
  const [passport, setPassport] = useOptimistic(data.passportCountry);
  const [, start] = useTransition();
  const sortedCountries = [...COUNTRY_CODES].map((c) => ({ code: c, name: countryName(c) })).sort((a, b) => a.name.localeCompare(b.name));

  function changePassport(value: string) {
    const next = value === NONE ? null : value;
    start(async () => {
      setPassport(next);
      const r = await setPassportCountry(next);
      if (!r.ok) toast.error(r.message);
    });
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-2xl border bg-card p-4">
        <div className="space-y-2">
          <Label htmlFor={ids("passport")}>Passport you travel on</Label>
          <Select value={passport ?? NONE} onValueChange={changePassport}>
            <SelectTrigger id={ids("passport")} className="w-full text-base data-[size=default]:h-12 md:text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              <SelectItem value={NONE} className="min-h-10">
                Not set
              </SelectItem>
              {sortedCountries.map((c) => (
                <SelectItem key={c.code} value={c.code} className="min-h-10">
                  <span aria-hidden>{flagEmoji(c.code)}</span> {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">Used only to link to your government&apos;s travel advice. Only you see it.</p>
        </div>
        <p className="flex gap-2 rounded-xl bg-muted px-3 py-2 text-sm">
          <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            Tripster doesn&apos;t say what you need: entry rules change and depend on your passport. Check the official advice for
            each country, then tick things off here.
          </span>
        </p>
        {countries.some((c) => esimLinks[c.code] && adviceFor(passport, c.code).kind !== "home") ? <PartnerNote /> : null}
      </section>

      {countries.length ? (
        countries.map((c) => (
          <CountryCard
            key={c.code}
            tripId={tripId}
            country={c}
            passport={passport}
            saved={data.entries[c.code] ?? { done: [], notes: null }}
            esim={esimLinks[c.code]}
          />
        ))
      ) : (
        <p className="flex items-start gap-2 rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
          <MapPinnedIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          Add stops with place search and the countries you&apos;re visiting show up here.
        </p>
      )}
    </div>
  );
}

function CountryCard({
  tripId,
  country,
  passport,
  saved,
  esim,
}: {
  tripId: string;
  country: { code: string; name: string };
  passport: string | null;
  saved: { done: EntryCheckKey[]; notes: string | null };
  esim?: PartnerLink;
}) {
  const ids = useIds();
  const [done, setDone] = useOptimistic(saved.done);
  const [notes, setNotes] = useState(saved.notes ?? "");
  const [pending, start] = useTransition();
  const advice = adviceFor(passport, country.code);
  const notesChanged = notes.trim() !== (saved.notes ?? "");

  function save(nextDone: EntryCheckKey[], nextNotes: string, toastDone = false) {
    start(async () => {
      setDone(nextDone);
      try {
        const r = await saveCountryEntry(tripId, country.code, { done: nextDone, notes: nextNotes });
        if (!r.ok) toast.error(r.message);
        else if (toastDone) toast.success("Notes saved");
      } catch {
        toast.error("Couldn't save that. Check your connection and try again.");
      }
    });
  }

  const toggle = (key: EntryCheckKey) => save(done.includes(key) ? done.filter((d) => d !== key) : [...done, key], notes);

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-4" aria-labelledby={ids("name")}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={ids("name")} className="font-heading text-lg font-extrabold">
          <span aria-hidden>{flagEmoji(country.code)}</span> {country.name}
        </h2>
        <span className="text-sm text-muted-foreground tabular-nums">
          {done.length}/{ENTRY_CHECKS.length}
          <span className="sr-only"> checked</span>
        </span>
      </div>

      {advice.kind === "home" ? (
        <p className="text-sm text-muted-foreground">This is your passport country: no entry checks to make.</p>
      ) : advice.kind === "official" ? (
        <a
          href={advice.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm font-semibold hover:bg-accent"
        >
          <span>
            Official advice for {country.name}
            <span className="block text-xs font-normal text-muted-foreground">{advice.name}: pick {country.name} from the list</span>
          </span>
          <ExternalLinkIcon className="size-4 shrink-0" aria-hidden />
        </a>
      ) : (
        <p className="text-sm text-muted-foreground">
          {passport
            ? `Check your government's official travel advice for ${country.name}, or ${country.name}'s embassy.`
            : "Set the passport you travel on above for a link to official advice."}
        </p>
      )}

      {esim && advice.kind !== "home" ? <PartnerChip link={esim} className="self-start" /> : null}

      {advice.kind !== "home" ? (
        <ul className="space-y-1">
          {ENTRY_CHECKS.map((c) => {
            const on = done.includes(c.key);
            return (
              <li key={c.key}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  aria-describedby={ids(`hint-${c.key}`)}
                  onClick={() => toggle(c.key)}
                  className="flex min-h-12 w-full items-start gap-3 rounded-xl px-1 py-1.5 text-left hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <span
                    className={cn(
                      "mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border-2 transition-colors",
                      on ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/50",
                    )}
                  >
                    {on ? <CheckIcon className="size-3.5" strokeWidth={3} aria-hidden /> : null}
                  </span>
                  <span className="min-w-0">
                    <span className={cn("block text-sm font-medium", on && "text-muted-foreground line-through decoration-1")}>{c.label}</span>
                    <span id={ids(`hint-${c.key}`)} className="block text-xs text-muted-foreground">
                      {c.hint}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor={ids("notes")}>Your notes</Label>
        <Textarea
          id={ids("notes")}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={MAX_ENTRY_NOTES}
          rows={3}
          placeholder="e.g. e-visa approved 3 May, reference in Documents; yellow fever card in the passport wallet"
        />
        {notesChanged ? (
          <Button type="button" variant="outline" className="h-10" disabled={pending} onClick={() => save(done, notes, true)}>
            Save notes
          </Button>
        ) : null}
      </div>
    </section>
  );
}
