import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChecklistView } from "@/components/checklist/checklist-view";
import { PackingView } from "@/components/checklist/packing-view";
import { EntryView } from "@/components/checklist/entry-view";
import { tripCountries } from "@/lib/entry";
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
      today={toDateOnly(new Date())}
      items={items}
      stops={stops}
      packing={
        <PackingView
          tripId={trip.id}
          viewerId={user.id}
          people={people.map(({ id, name }) => ({ id, name }))}
          data={packing}
          suggestionFor={suggestionFor}
        />
      }
      entry={<EntryView tripId={trip.id} countries={tripCountries(data.stops)} data={entry} />}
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
