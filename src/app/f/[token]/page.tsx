import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarIcon, HeartIcon } from "lucide-react";
import { ItineraryView } from "@/components/itinerary/itinerary-view";
import { TripCover } from "@/components/trip/trip-cover";
import { Skeleton } from "@/components/ui/skeleton";
import { parseDateOnly, toDateOnly } from "@/lib/dates";
import { formatDateRange } from "@/lib/format";
import { getFamilyTrip } from "@/server/shared-trips";

// /f/<token>: the itinerary for family and friends at home. No login; the
// link itself is the key. Read-only, no prices or booking details, never
// listed anywhere, and not for search engines.

export async function generateMetadata({ params }: PageProps<"/f/[token]">): Promise<Metadata> {
  const { token } = await params;
  const data = await getFamilyTrip(token);
  return {
    title: data ? data.trip.title : "Link not found",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default function FamilyPage({ params }: PageProps<"/f/[token]">) {
  return (
    <Suspense fallback={<FamilySkeleton />}>
      <Family params={params} />
    </Suspense>
  );
}

async function Family({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const data = await getFamilyTrip(token);
  if (!data) notFound(); // wrong, reset, turned off, or its maker left the trip

  const { trip } = data;
  const dates = formatDateRange(trip.startDate ? parseDateOnly(trip.startDate) : null, trip.endDate ? parseDateOnly(trip.endDate) : null);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="relative overflow-hidden rounded-3xl">
        <TripCover types={trip.types} coverImageUrl={trip.coverImageUrl} priority className="aspect-[5/2]" />
      </div>
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
          <HeartIcon className="size-4" aria-hidden /> Shared with you by {trip.sharedBy}
        </p>
        <h1 className="font-heading text-[2rem] leading-[0.98] font-black tracking-[-0.02em] text-balance sm:text-5xl">{trip.title}</h1>
        {dates ? (
          <p className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
            <CalendarIcon className="size-4" aria-hidden /> {dates}
          </p>
        ) : null}
        <p className="text-sm text-muted-foreground">
          Where they&apos;ll be each day, where they&apos;re staying and when they travel. Times are local to each place. This page
          updates as the trip changes.
        </p>
      </div>
      <ItineraryView
        tripId=""
        currency={trip.currency}
        today={toDateOnly(new Date())}
        trip={{ startDate: trip.startDate, endDate: trip.endDate }}
        items={[...data.stops.flatMap((s) => s.items), ...data.tripItems]}
        stops={data.stops}
        readOnly
      />
    </div>
  );
}

function FamilySkeleton() {
  return (
    <div className="mx-auto max-w-2xl space-y-4" aria-hidden>
      <Skeleton className="aspect-[5/2] rounded-3xl" />
      <Skeleton className="h-24 w-full rounded-2xl" />
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}
