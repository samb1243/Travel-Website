"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { BellOffIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { unsubscribeFromEmail } from "@/server/actions/reminders";

const TEXT = {
  reminders: { what: "reminder emails", question: "Stop emails about bookings coming up and trips starting tomorrow?", button: "Stop reminder emails" },
  activity: { what: "group update emails", question: "Stop the daily emails about what others changed on trips you plan together?", button: "Stop group updates" },
} as const;

export function UnsubscribeButton({ userId, token, kind }: { userId: string; token: string; kind: "reminders" | "activity" }) {
  const [state, setState] = useState<"idle" | "done" | "invalid">("idle");
  const [pending, start] = useTransition();
  const text = TEXT[kind];

  if (state === "done") {
    return (
      <p className="text-muted-foreground">
        Done: no more {text.what}. You can switch them back on in{" "}
        <Link href="/profile/emails" className="font-semibold text-foreground underline underline-offset-4">
          Profile → Emails
        </Link>
        .
      </p>
    );
  }
  if (state === "invalid" || !userId || !token) {
    return <p className="text-muted-foreground">This link doesn&apos;t work. Switch {text.what} off in Profile → Emails instead.</p>;
  }
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground">{text.question}</p>
      <Button
        size="lg"
        className="h-12"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await unsubscribeFromEmail(userId, token, kind);
            setState(r.ok ? "done" : "invalid");
          })
        }
      >
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : <BellOffIcon aria-hidden />}
        {text.button}
      </Button>
    </div>
  );
}
