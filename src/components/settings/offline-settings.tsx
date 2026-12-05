"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Trash2Icon } from "lucide-react";
import { SavedTripsList } from "@/components/offline/saved-trips-list";
import { SettingSwitch } from "@/components/settings/setting-switch";
import { Button } from "@/components/ui/button";
import { clearSavedTrips, offlineSavingOn, offlineSupported, setOfflineSaving } from "@/lib/offline";

/**
 * Settings → Trips on this device: what's saved for use without a connection,
 * and whether to save trips here at all (worth switching off on a shared computer).
 */
export function OfflineSettings() {
  const [state, setState] = useState<{ supported: boolean; on: boolean } | null>(null);
  const [version, setVersion] = useState(0);
  const [pending, start] = useTransition();

  useEffect(() => {
    // Read from this browser after it loads
    setState({ supported: offlineSupported(), on: offlineSavingOn() }); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);

  if (!state) return null;
  if (!state.supported) {
    return <p className="text-sm text-muted-foreground">This browser can&apos;t keep trips for use without a connection.</p>;
  }

  function remove(andStop: boolean) {
    start(async () => {
      await clearSavedTrips();
      if (andStop) setOfflineSaving(false);
      setState((s) => s && { ...s, on: andStop ? false : s.on });
      setVersion((v) => v + 1);
      toast.success(andStop ? "Trips won't be saved on this device" : "Saved trips removed from this device");
    });
  }

  return (
    <div className="space-y-5">
      <SettingSwitch
        label="Save my trips on this device"
        hint="Your current and upcoming trips are saved when you open My trips, so they open without a connection. Turn this off on a computer other people use."
        checked={state.on}
        disabled={pending}
        onChange={(on) => {
          if (on) {
            setOfflineSaving(true);
            setState({ ...state, on: true });
            toast.success("Trips will be saved next time you open My trips");
          } else remove(true);
        }}
      />
      <div className="space-y-3 border-t pt-5">
        <h2 className="font-semibold">Saved here now</h2>
        <SavedTripsList key={version} variant="settings" />
        <Button type="button" variant="outline" className="h-11" disabled={pending} onClick={() => remove(false)}>
          <Trash2Icon aria-hidden /> Remove saved trips
        </Button>
      </div>
    </div>
  );
}
