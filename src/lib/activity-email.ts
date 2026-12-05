// The daily "what's new" email for trips planned together. Pure (unit-tested);
// who gets it and when is in src/server/activity-digest.ts.

import { describeActivity, type ActivityLike } from "@/lib/activity";
import { plural } from "@/lib/format";

/** Lines in one email; the rest is "and 12 more" with a link */
export const DIGEST_MAX_LINES = 20;

export type DigestEvent = ActivityLike & { actorName: string | null };

/** "Sophie marked Ferry to Cacilhas as booked" */
export function activityLine(e: DigestEvent): string {
  const [before, subject, after] = describeActivity(e);
  const who = e.actorName?.split(" ")[0] ?? "Someone";
  return `${who} ${before}${subject ? ` ${subject}` : ""}${after ? (after.startsWith(":") ? after : ` ${after}`) : ""}`;
}

export function activityDigestEmail(p: {
  name: string;
  tripTitle: string;
  tripUrl: string;
  unsubscribeUrl: string;
  /** Oldest first */
  events: DigestEvent[];
}): { subject: string; text: string } {
  const shown = p.events.slice(-DIGEST_MAX_LINES);
  const hidden = p.events.length - shown.length;
  const people = [...new Set(p.events.map((e) => e.actorName?.split(" ")[0] ?? "Someone"))];
  const who = people.length === 1 ? people[0] : people.length === 2 ? `${people[0]} and ${people[1]}` : `${people[0]} and ${plural(people.length - 1, "other")}`;
  return {
    subject: `${who} updated ${p.tripTitle}`,
    text: [
      `Hi ${p.name},`,
      "",
      `What's new on ${p.tripTitle} since you last looked (${plural(p.events.length, "change")}):`,
      "",
      ...(hidden ? [`• …and ${plural(hidden, "earlier change")}`] : []),
      ...shown.map((e) => `• ${activityLine(e)}`),
      "",
      `See it all in Tripster: ${p.tripUrl}`,
      "",
      "—",
      "You get this once a day at most, when others change a trip you're planning together.",
      `Stop these emails: ${p.unsubscribeUrl}`,
    ].join("\n"),
  };
}
