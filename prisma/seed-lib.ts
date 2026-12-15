// Builds one trip from seed data (prisma/seed-data.ts, prisma/examples-data.ts):
// its stops, bookings, and for trips planned together, members, spending and
// comments. Used by the demo seed and the live site's example trips.

import type { PrismaClient } from "../src/generated/prisma/client";
import { refreshTripSummary } from "../src/server/trip-summary";
import type { RateTable } from "../src/lib/convert";
import { addDays, atTime, parseDateOnly } from "../src/lib/dates";
import { makeTripSlug } from "../src/lib/slug";
import type { SeedItem, SeedTrip } from "./seed-data";

function itemData(item: SeedItem, tripStart: Date, position: number, users: Map<string, string>) {
  const when = (at?: [number, string?]) => {
    if (!at) return null;
    const day = addDays(tripStart, at[0]);
    return at[1] ? atTime(day, at[1]) : day;
  };
  return {
    position,
    category: item.category,
    title: item.title,
    provider: item.provider ?? null,
    startAt: when(item.start),
    endAt: when(item.end),
    allDay: !!item.start && !item.start[1],
    fromPlace: item.from ?? null,
    toPlace: item.to ?? null,
    cost: item.cost ?? null,
    currency: item.currency ?? null,
    status: item.status ?? null,
    payment: item.payment ?? null,
    address: item.address ?? null,
    confirmationCode: item.confirmationCode ?? null,
    notes: item.notes ?? null,
    privateNotes: item.privateNotes ?? null,
    // Relation form (not paidById): these items are created with createdBy too
    ...(item.paidBy && users.has(item.paidBy) ? { paidBy: { connect: { id: users.get(item.paidBy)! } } } : {}),
    links: {
      create: (item.links ?? []).map((l, i) => ({ ...l, position: i })),
    },
  };
}

/** Undated items last; otherwise chronological. */
function byStart(a: SeedItem, b: SeedItem) {
  const key = (i: SeedItem) =>
    i.start ? i.start[0] * 10000 + (i.start[1] ? Number(i.start[1].replace(":", "")) : -1) : Infinity;
  return key(a) - key(b);
}

/** Creates the trip; `users` maps the seed's emails to user ids. */
export async function createSeedTrip(db: PrismaClient, t: SeedTrip, users: Map<string, string>, rates: RateTable) {
  const start = parseDateOnly(t.startDate);
  const ownerId = users.get(t.ownerEmail);
  if (!ownerId) throw new Error(`Unknown seed owner ${t.ownerEmail}`);

  const trip = await db.trip.create({
    data: {
      ownerId,
      slug: makeTripSlug(t.title, t.slugSuffix),
      title: t.title,
      types: t.types,
      visibility: t.visibility,
      description: t.description,
      coverImageUrl: t.coverImageUrl ?? null,
      startDate: start,
      endDate: parseDateOnly(t.endDate),
      currency: t.currency,
      budget: t.budget ?? null,
      travellers: t.travellers,
      publishedAt: t.visibility === "PUBLIC" ? new Date() : null,
      items: {
        create: [...(t.items ?? [])]
          .sort(byStart)
          .map((item, i) => ({ ...itemData(item, start, i, users), createdBy: { connect: { id: ownerId } } })),
      },
    },
  });

  for (const [position, s] of t.stops.entries()) {
    await db.stop.create({
      data: {
        tripId: trip.id,
        position,
        name: s.name,
        region: s.region ?? null,
        country: s.country,
        countryCode: s.countryCode,
        lat: s.lat,
        lng: s.lng,
        arriveOn: addDays(start, s.days[0]),
        departOn: addDays(start, s.days[1]),
        notes: s.notes ?? null,
        items: {
          create: [...(s.items ?? [])]
            .sort(byStart)
            .map((item, i) => ({
              ...itemData(item, start, i, users),
              trip: { connect: { id: trip.id } },
              createdBy: { connect: { id: ownerId } },
            })),
        },
      },
    });
  }

  for (const email of t.members ?? []) {
    await db.tripMember.create({ data: { tripId: trip.id, userId: users.get(email)! } });
  }
  for (const p of t.settlements ?? []) {
    await db.settlement.create({
      data: { tripId: trip.id, fromId: users.get(p.from)!, toId: users.get(p.to)!, amount: p.amount, currency: t.currency, createdById: ownerId },
    });
  }
  for (const [n, x] of (t.spending ?? []).entries()) {
    await db.expense.create({
      data: {
        tripId: trip.id,
        clientId: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
        amount: x.amount,
        currency: x.currency ?? t.currency,
        category: x.category,
        note: x.note,
        spentOn: new Date(`${x.on}T00:00:00Z`),
        paidById: users.get(x.paidBy)!,
        createdById: users.get(x.paidBy)!,
      },
    });
  }
  for (const [n, c] of (t.comments ?? []).entries()) {
    const item = await db.item.findFirstOrThrow({ where: { tripId: trip.id, title: c.item }, select: { id: true } });
    const at = new Date(Date.now() - (t.comments!.length - n) * 60 * 60 * 1000); // an hour apart, oldest first
    await db.itemComment.create({ data: { itemId: item.id, tripId: trip.id, authorId: users.get(c.by)!, body: c.text, createdAt: at } });
    await db.activityEvent.create({
      data: { tripId: trip.id, actorId: users.get(c.by)!, kind: "COMMENTED", subjectId: item.id, subject: c.item, detail: { text: c.text.slice(0, 80) }, createdAt: at },
    });
  }
  for (const p of t.sharedPacking ?? []) {
    await db.packingItem.create({
      data: { tripId: trip.id, name: p.name, category: p.category, quantity: p.quantity ?? 1, bringerId: p.bringer ? users.get(p.bringer)! : null },
    });
  }

  const summary = await refreshTripSummary(db, trip.id, rates);
  return { trip, summary };
}
