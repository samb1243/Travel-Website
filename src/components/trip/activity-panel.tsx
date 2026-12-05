"use client";

import { useState, useTransition } from "react";
import { ActivityIcon, Loader2Icon } from "lucide-react";
import { ResponsiveSheet } from "@/components/builder/responsive-sheet";
import { Button } from "@/components/ui/button";
import { describeActivity } from "@/lib/activity";
import { addDays, parseDateOnly, toDateOnly } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { formatLocalTime } from "@/lib/display";
import { useDisplayPrefs } from "@/components/display-prefs";
import { openActivity } from "@/server/actions/activity";
import type { ActivityRow } from "@/server/activity";

/**
 * Trip header (trips planned together): "who changed what", with a dot when
 * the others have changed something since you last looked.
 */
export function ActivityPanel({ tripId, viewerId, unseen }: { tripId: string; viewerId: string; unseen: number }) {
  const [open, setOpen] = useState(false);
  const prefs = useDisplayPrefs();
  const [events, setEvents] = useState<ActivityRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [, start] = useTransition();

  function show() {
    setOpen(true);
    setFailed(false);
    start(async () => {
      try {
        setEvents(await openActivity(tripId));
      } catch {
        setFailed(true);
      }
    });
  }

  // Grouped by the viewer's own day
  const localDay = (iso: string) => toDateOnly(new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60_000));
  const today = localDay(new Date().toISOString());
  const yesterday = toDateOnly(addDays(parseDateOnly(today), -1));
  const dayLabel = (d: string) => (d === today ? "Today" : d === yesterday ? "Yesterday" : formatDate(parseDateOnly(d), { weekday: true }));
  const days: { day: string; events: ActivityRow[] }[] = [];
  for (const e of events ?? []) {
    const day = localDay(e.createdAt);
    if (days.at(-1)?.day === day) days.at(-1)!.events.push(e);
    else days.push({ day, events: [e] });
  }

  return (
    <>
      <Button type="button" variant="outline" size="lg" className="relative h-11 rounded-xl border-2 px-4 font-bold" onClick={show}>
        <ActivityIcon aria-hidden /> Activity
        {unseen > 0 ? (
          <span className="ml-0.5 rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground tabular-nums">
            {unseen > 99 ? "99+" : unseen}
            <span className="sr-only"> new</span>
          </span>
        ) : null}
      </Button>
      <ResponsiveSheet open={open} onOpenChange={setOpen} title="Activity" description="Changes by everyone planning this trip, newest first.">
        {failed ? (
          <p className="text-sm text-muted-foreground">Couldn&apos;t load the activity. Check your connection.</p>
        ) : events === null ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" aria-hidden /> Loading…
          </p>
        ) : events.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing yet. Changes anyone makes to the trip show up here.</p>
        ) : (
          <div className="space-y-5">
            {days.map(({ day, events: list }) => (
              <section key={day} className="space-y-2">
                <h3 className="text-sm font-semibold text-muted-foreground">{dayLabel(day)}</h3>
                <ul className="space-y-2">
                  {list.map((e) => {
                    const [before, subject, after] = describeActivity(e);
                    const who = e.actorId === viewerId ? "You" : (e.actorName?.split(" ")[0] ?? "Someone");
                    return (
                      <li key={e.id} className="flex gap-3 text-sm">
                        <time dateTime={e.createdAt} className="min-w-11 shrink-0 pt-0.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                          {formatLocalTime(new Date(e.createdAt), prefs)}
                        </time>
                        <p className="min-w-0 break-words">
                          <span className="font-semibold">{who}</span> {before}
                          {subject ? <span className="font-semibold"> {subject}</span> : null}
                          {after ? (after.startsWith(":") ? after : ` ${after}`) : null}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </ResponsiveSheet>
    </>
  );
}
