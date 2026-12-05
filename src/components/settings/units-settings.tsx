"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { setDisplayPrefs } from "@/components/display-prefs";
import { ChoiceList } from "@/components/settings/choice-list";
import { formatClock, formatDistance, formatTemp, tempUnit, type DisplayPrefs } from "@/lib/display";
import { saveDisplayPrefs } from "@/server/actions/settings";

// Fixed examples, so the choices show what they'll look like
const DEPARTS = new Date(Date.UTC(2027, 1, 4, 18, 40));
const ARRIVES = new Date(Date.UTC(2027, 1, 5, 7, 15));

/** Settings → Time and units: used on itineraries, the checklist, maps, weather and printouts */
export function UnitsSettings({ saved }: { saved: DisplayPrefs }) {
  const [prefs, setPrefs] = useOptimistic(saved);
  const [pending, start] = useTransition();

  function save(next: DisplayPrefs) {
    start(async () => {
      setPrefs(next);
      setDisplayPrefs(next); // the rest of the app follows straight away
      const r = await saveDisplayPrefs(next);
      if (r.ok) toast.success("Saved");
      else {
        setDisplayPrefs(saved);
        toast.error(r.message);
      }
    });
  }

  return (
    <div className="space-y-6">
      <ChoiceList
        legend="Times"
        value={prefs.hour12 ? "12" : "24"}
        onChange={(v) => save({ ...prefs, hour12: v === "12" })}
        disabled={pending}
        options={[
          { value: "24", label: "24-hour", description: `${formatClock(DEPARTS, { hour12: false })} → ${formatClock(ARRIVES, { hour12: false })}` },
          { value: "12", label: "12-hour", description: `${formatClock(DEPARTS, { hour12: true })} → ${formatClock(ARRIVES, { hour12: true })}` },
        ]}
      />
      <ChoiceList
        legend="Distances and temperatures"
        value={prefs.imperial ? "imperial" : "metric"}
        onChange={(v) => save({ ...prefs, imperial: v === "imperial" })}
        disabled={pending}
        options={[
          {
            value: "metric",
            label: "Kilometres and °C",
            description: `${formatDistance(1200, { imperial: false })}, ${formatTemp(22, { imperial: false })}${tempUnit({ imperial: false })}`,
          },
          {
            value: "imperial",
            label: "Miles and °F",
            description: `${formatDistance(1200, { imperial: true })}, ${formatTemp(22, { imperial: true })}${tempUnit({ imperial: true })}`,
          },
        ]}
      />
    </div>
  );
}
