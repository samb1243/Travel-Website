"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { DownloadIcon, Trash2Icon } from "lucide-react";
import { Field, FormError } from "@/components/auth/form-bits";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { plural } from "@/lib/format";
import { clearOffline } from "@/lib/offline";
import { deleteAccount } from "@/server/actions/account";

/** Profile → Download or delete: download everything, or delete the account for good */
export function YourData({ email, ownedTrips, sharedOwnedTrips }: { email: string; ownedTrips: number; sharedOwnedTrips: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const matches = typed.trim().toLowerCase() === email.toLowerCase();

  function confirmDelete() {
    setMessage(null);
    start(async () => {
      const r = await deleteAccount(typed);
      if (!r.ok) return setMessage(r.message);
      // Trips saved for offline use on this device go too
      await clearOffline().catch(() => {});
      await authClient.signOut().catch(() => {});
      toast.success("Your account is deleted.");
      router.replace("/");
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          One file with your account, settings and every trip you plan, to keep or move elsewhere.
        </p>
        <Button asChild variant="outline" className="h-11">
          <a href="/api/account/export" download>
            <DownloadIcon aria-hidden /> Download your data
          </a>
        </Button>
      </div>

      <div className="space-y-2 border-t pt-5">
        <p className="text-sm text-muted-foreground">
          Deletes your account and everything in it, straight away. This can&apos;t be undone.
        </p>
        <AlertDialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (!o) {
              setTyped("");
              setMessage(null);
            }
          }}
        >
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="h-11 border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive">
              <Trash2Icon aria-hidden /> Delete account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-2 text-left">
                  <ul className="list-disc space-y-1 pl-5">
                    <li>
                      {ownedTripsLine(ownedTrips, sharedOwnedTrips)}
                    </li>
                    <li>You leave other people&apos;s trips, and your comments are deleted.</li>
                    <li>Your photos, settings and sign-in are deleted.</li>
                  </ul>
                  <p>Want a copy first? Download your data before you go.</p>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Field
              id="confirm-email"
              label={`Type ${email} to confirm`}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              inputMode="email"
            />
            <FormError message={message} />
            <AlertDialogFooter>
              <AlertDialogCancel className="h-11">Keep my account</AlertDialogCancel>
              <Button variant="destructive" className="h-11" disabled={!matches || pending} onClick={confirmDelete}>
                {pending ? "Deleting…" : "Delete my account"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

/** "Your 3 trips are deleted, including 2 you plan with other people: they lose them too." */
function ownedTripsLine(owned: number, shared: number) {
  if (!owned) return "You don't own any trips.";
  if (owned === 1) return shared ? "Your trip is deleted, also for the people you plan it with." : "Your trip is deleted.";
  const base = `Your ${plural(owned, "trip")} are deleted`;
  if (!shared) return `${base}.`;
  return `${base}, including ${shared === 1 ? "one" : shared} you plan with other people: they lose ${shared === 1 ? "it" : "them"} too.`;
}
