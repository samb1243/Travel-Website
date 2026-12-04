// "Who changed what" on a trip: how each kind of event reads, which ones merge
// when repeated, and grouping by day. Pure functions (unit-tested); recording
// is in src/server/activity.ts.

import type { ActivityKind, ItemStatus, PaymentStatus, Visibility } from "@/generated/prisma/enums";
import { PAYMENT_META, STATUS_META } from "@/lib/status";

/** The same person changing the same thing again within this time is one event */
export const MERGE_WITHIN_MS = 10 * 60 * 1000;
/** Kinds that merge: repeated saves, not one-off happenings */
export const MERGING_KINDS: readonly ActivityKind[] = [
  "STOP_CHANGED",
  "ITEM_CHANGED",
  "ITEM_STATUS",
  "ITEM_PAYMENT",
  "TRIP_CHANGED",
  "ROUTE_REORDERED",
  "SPENDING_CHANGED",
  "PACKING_BRINGING",
  "VISIBILITY_CHANGED",
];

/** Shown in the panel; older events are kept for a year */
export const ACTIVITY_SHOWN = 100;

export type ActivityDetail = {
  status?: ItemStatus | null;
  payment?: PaymentStatus | null;
  visibility?: Visibility;
  /** Spending: "€12.50" */
  amount?: string;
  /** Packing: who's bringing it (a name, or null for nobody) */
  bringer?: string | null;
  /** Comments: the start of what was said */
  text?: string;
  /** Removing someone: their name */
  person?: string;
};

export type ActivityLike = { kind: ActivityKind; subject: string | null; detail: ActivityDetail | null };

const VISIBILITY_WORDS: Record<Visibility, string> = { PRIVATE: "private", UNLISTED: "unlisted (link only)", PUBLIC: "public" };

/**
 * The sentence after the person's name, split so the thing it's about can be
 * shown in bold: ["marked", "Ferry to Cacilhas", "as booked"].
 */
export function describeActivity(e: ActivityLike): [before: string, subject: string | null, after: string] {
  const s = e.subject;
  const d = e.detail ?? {};
  switch (e.kind) {
    case "STOP_ADDED":
      return ["added the stop", s, ""];
    case "STOP_CHANGED":
      return ["changed the stop", s, ""];
    case "STOP_REMOVED":
      return ["removed the stop", s, ""];
    case "ROUTE_REORDERED":
      return ["changed the order of the stops", null, ""];
    case "ITEM_ADDED":
      return ["added", s, ""];
    case "ITEM_CHANGED":
      return ["changed", s, ""];
    case "ITEM_REMOVED":
      return ["removed", s, ""];
    case "ITEM_STATUS":
      return ["marked", s, d.status ? `as ${STATUS_META[d.status].label.toLowerCase()}` : "as no status"];
    case "ITEM_PAYMENT":
      return ["marked", s, d.payment ? `as ${PAYMENT_META[d.payment].label.toLowerCase()}` : "as payment not set"];
    case "DOCUMENT_ADDED":
      return ["added a document to", s, ""];
    case "DOCUMENT_REMOVED":
      return ["removed a document from", s, ""];
    case "TRIP_CHANGED":
      return ["changed the trip's details", null, ""];
    case "VISIBILITY_CHANGED":
      return [`made the trip ${d.visibility ? VISIBILITY_WORDS[d.visibility] : "private"}`, null, ""];
    case "PERSON_JOINED":
      return ["joined the trip", null, ""];
    case "PERSON_LEFT":
      return ["left the trip", null, ""];
    case "PERSON_REMOVED":
      return [`removed ${d.person ?? "someone"} from the trip`, null, ""];
    case "SPENDING_ADDED":
      return [`added spending${d.amount ? ` of ${d.amount}` : ""}:`, s, ""];
    case "SPENDING_CHANGED":
      return ["changed spending:", s, ""];
    case "SPENDING_REMOVED":
      return ["removed spending:", s, ""];
    case "SETTLED":
      return [`recorded a payment${d.amount ? ` of ${d.amount}` : ""}`, s, ""];
    case "SETTLEMENT_UNDONE":
      return ["undid a payment", s, ""];
    case "PACKING_SHARED":
      return ["added to the shared packing list:", s, ""];
    case "PACKING_BRINGING":
      return ["said", s, d.bringer ? `is brought by ${d.bringer}` : "needs someone to bring it"];
    case "COMMENTED":
      return ["commented on", s, d.text ? `: “${d.text}”` : ""];
  }
}

/** Keeps the start of a comment for the feed */
export function snippet(text: string, max = 80): string {
  const one = text.replace(/\s+/g, " ").trim();
  return one.length > max ? `${one.slice(0, max - 1).trimEnd()}…` : one;
}

/** Events from other people since you last looked */
export function unseenCount(events: { actorId: string | null; createdAt: string }[], viewerId: string, seenAt: string | null): number {
  return events.filter((e) => e.actorId !== viewerId && (!seenAt || e.createdAt > seenAt)).length;
}
