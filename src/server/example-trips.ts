import "server-only";
import { cacheLife } from "next/cache";
import { db } from "@/lib/db";
import { EXAMPLES_EMAIL } from "@/lib/brand";

type ExampleTrip = { slug: string; title: string; days: number };

/**
 * Wayfold's own public trips (prisma/examples-data.ts), for the signs on the
 * home page. Kept for an hour, so that visits to the home page don't each wake
 * the database; newly loaded trips join the signs within the hour or so.
 * Empty when there are none or the database can't be reached (it's also asked
 * during the build): the home page has to work without them.
 */
export async function listExampleTrips(): Promise<ExampleTrip[]> {
  "use cache";
  const trips = await readExampleTrips().catch((e: unknown) => {
    console.error("[home] can't list the example trips:", e instanceof Error ? e.message : e);
    return [];
  });
  if (trips.length) cacheLife("hours");
  else cacheLife("seconds"); // look again soon
  return trips;
}

async function readExampleTrips(): Promise<ExampleTrip[]> {
  const rows = await db.trip.findMany({
    where: { visibility: "PUBLIC", owner: { email: EXAMPLES_EMAIL } },
    orderBy: { slug: "asc" },
    select: { slug: true, title: true, durationDays: true },
  });
  return rows.map((t) => ({ slug: t.slug, title: t.title, days: t.durationDays ?? 1 }));
}
