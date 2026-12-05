"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { HelpCircleIcon, LaptopIcon, Loader2Icon, LogOutIcon, SmartphoneIcon, TabletIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { DeviceKind } from "@/lib/devices";
import { signOutDevice, signOutOtherDevices } from "@/server/actions/settings";

export type DeviceRow = { id: string; label: string; kind: DeviceKind; current: boolean; signedIn: string; active: string };

const ICONS = { phone: SmartphoneIcon, tablet: TabletIcon, computer: LaptopIcon, unknown: HelpCircleIcon } as const;

/** Settings → Signed-in devices: everywhere you're logged in, and a way to log any of them out */
export function DeviceList({ devices }: { devices: DeviceRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const others = devices.filter((d) => !d.current);

  function run(key: string, action: () => Promise<{ ok: boolean; message?: string }>) {
    setBusy(key);
    start(async () => {
      const r = await action();
      if (r.ok) toast.success(r.message ?? "Done");
      else toast.error(r.message ?? "Couldn't do that. Try again.");
      router.refresh();
      setBusy(null);
    });
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
        {devices.map((d) => {
          const Icon = ICONS[d.kind];
          return (
            <li key={d.id} className="flex items-center gap-3 px-4 py-3">
              <Icon className="size-6 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {d.label}
                  {d.current ? <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-bold text-primary">This device</span> : null}
                </p>
                <p className="text-sm text-muted-foreground">
                  {d.current ? "Active now" : d.active}. Logged in {d.signedIn}.
                </p>
              </div>
              {d.current ? null : (
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 shrink-0"
                  disabled={busy !== null}
                  onClick={() => run(d.id, () => signOutDevice(d.id))}
                  aria-label={`Log out ${d.label}, logged in ${d.signedIn}`}
                >
                  {busy === d.id ? <Loader2Icon className="animate-spin" aria-hidden /> : <LogOutIcon aria-hidden />}
                  Log out
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      {others.length > 1 ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="outline" className="h-11" disabled={busy !== null}>
              <LogOutIcon aria-hidden /> Log out all other devices
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Log out {others.length} other devices?</AlertDialogTitle>
              <AlertDialogDescription>
                You stay logged in here. On the others, you&apos;ll need to log in again.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
              <AlertDialogAction className="h-11" onClick={() => run("all", signOutOtherDevices)}>
                Log out other devices
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </div>
  );
}
