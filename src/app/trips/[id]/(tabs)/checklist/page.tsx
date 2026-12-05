import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChecklistView } from "@/components/checklist/checklist-view";
import { PackingView } from "@/components/checklist/packing-view";
import { EntryView } from "@/components/checklist/entry-view";
import { tripCountries } from "@/lib/entry";
import { esimLinkFor, partnerConfigFrom, partnerLinkFor, type PartnerLink } from "@/lib/partners";
import { getEntryData } from "@/server/entry";
import { Skeleton } from "@/components/ui/skeleton";
import { toDateOnly } from "@/lib/dates";
import { nightsAway, packingTripLabel } from "@/lib/packing";
import { primaryTripType, TRIP_TYPE_META } from "@/lib/trip-types";
import { getPackingList } from "@/server/packing";
import { getTripPeople } from "@/server/people";
import { loadEditorTrip } from "@/server/trip-page";
import { getTripBuilderData } from "@/server/trips";

export const metadata: Metadata = { title: "Checklist" };

export default function ChecklistPage({ params }: PageProps<"/trips/[id]/checklist">) {
  return (
    <Suspense fallback={<ChecklistSkeleton />}>
      <Checklist params={params} />
    </Suspense>
  );
}

async function Checklist({ params }: { params: Promise<{ id: string }> }) {
  const { trip, user } = await loadEditorTrip(params, "/checklist");
  const [data, packing, { people }, entry] = await Promise.all([
    getTripBuilderData(trip.id, user.id),
    getPackingList(trip.id, user.id),
    getTripPeople(trip.id, user.id),
    getEntryData(trip.id, user.id),
  ]);
  if (!data) notFound();

  // Items already come sorted by time; the checklist regroups them by status.
  const items = [...data.stops.flatMap((s) => s.items), ...data.tripItems];
  const stops = data.stops.map(({ id, name, arriveOn }) => ({ id, name, arriveOn }));
  const today = toDateOnly(new Date());

  // Partner searches (affiliate links) for things still to book, and eSIMs per country
  const partners = partnerConfigFrom(process.env);
  const stopById = new Map(data.stops.map((s) => [s.id, s]));
  const partnerLinks: Record<string, PartnerLink> = {};
  for (const i of items) {
    const link = partnerLinkFor(i, (i.stopId && stopById.get(i.stopId)) || null, partners, today);
    if (link) partnerLinks[i.id] = link;
  }
  const countries = tripCountries(data.stops);
  const esimLinks: Record<string, PartnerLink> = {};
  for (const c of countries) {
    const link = esimLinkFor(c, partners);
    if (link) esimLinks[c.code] = link;
  }

  const type = primaryTripType(trip.types);
  const hasDates = Boolean(trip.startDate && trip.endDate);
  const suggestionFor = packingTripLabel(
    type === "OTHER" ? null : TRIP_TYPE_META[type].label,
    hasDates ? nightsAway(toDateOnly(trip.startDate!), toDateOnly(trip.endDate!)) : null,
  );

  return (
    <ChecklistView
      tripId={trip.id}
      currency={trip.currency}
      today={today}
      items={items}
      stops={stops}
      partnerLinks={partnerLinks}
      packing={
        <PackingView
          tripId={trip.id}
          viewerId={user.id}
          people={people.map(({ id, name }) => ({ id, name }))}
          data={packing}
          suggestionFor={suggestionFor}
        />
      }
      entry={<EntryView tripId={trip.id} countries={countries} data={entry} esimLinks={esimLinks} />}
    />
  );
}

function ChecklistSkeleton() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Skeleton className="h-28 w-full rounded-2xl" />
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-24 w-full rounded-2xl" />
      ))}
    </div>
  );
}
