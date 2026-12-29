// Adds one demo trip with everything long and expensive to the browser-test
// database: a 100-character title, real place names that don't break, and
// prices in the millions, and someone with a very long name. Run by phone-width.spec.ts, which deletes it again.

import { PrismaPg } from "@prisma/adapter-pg";
import type { SeedTrip } from "../prisma/seed-data";
import { createSeedTrip } from "../prisma/seed-lib";
import { PrismaClient } from "../src/generated/prisma/client";
import { APPROX_RATES } from "../src/lib/convert";
import { e2eDatabaseUrl } from "./database";

const LUKAS = "lukas@example.com";
const SOPHIE = "sophie@example.com";
const LONG_NAME = "long-name-e2e@example.com";
const LONG_PLACE = "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogoch";

const trip: SeedTrip = {
  ownerEmail: LUKAS,
  slugSuffix: "long-e2e",
  title: `Honeymoon by sleeper train to ${LONG_PLACE}, then Japan`,
  types: ["MULTI_CITY", "ROAD_TRIP"],
  visibility: "PUBLIC",
  description: `Everything about this trip is long, so the pages have to cope on a small phone. We start in ${LONG_PLACE} and finish in Japan.`,
  startDate: "2027-09-01",
  endDate: "2027-09-24",
  currency: "JPY",
  budget: 12_500_000,
  travellers: 2,
  members: [SOPHIE, LONG_NAME],
  settlements: [{ from: SOPHIE, to: LUKAS, amount: 1_250_000 }],
  spending: [
    { on: "2027-09-02", amount: 1_250_000, category: "FOOD", note: "Anniversary dinner with the tasting menu and matching drinks", paidBy: LUKAS },
    { on: "2027-09-03", amount: 125_000_000, currency: "IDR", category: "OTHER", note: "Paid in rupiah", paidBy: SOPHIE },
  ],
  sharedPacking: [{ name: "Universal travel adapter with four USB sockets and a spare fuse", category: "ELECTRONICS", quantity: 2, bringer: SOPHIE }],
  items: [
    { category: "OTHER", title: "Worldwide annual multi-trip travel insurance with winter sports cover", cost: 1_250_000, status: "BOOKED", payment: "PAID", paidBy: SOPHIE },
  ],
  stops: [
    {
      name: LONG_PLACE,
      region: "Isle of Anglesey / Sir Ynys Môn",
      country: "United Kingdom",
      countryCode: "GB",
      lat: 53.2232,
      lng: -4.2005,
      days: [0, 5],
      items: [
        {
          category: "ACCOMMODATION",
          title: "The Grand Railway Hotel, superior double room with breakfast and a sea view",
          provider: "The Grand Railway Hotel Company",
          start: [0, "15:00"],
          end: [5, "11:00"],
          cost: 1_250_000,
          status: "BOOKED",
          payment: "PAY_ON_ARRIVAL",
          confirmationCode: "GRANDRAILWAYHOTEL-2027-0901-000123456",
          address: `1 Station Road, ${LONG_PLACE}, Isle of Anglesey, LL61 5UJ`,
          links: [{ kind: "BOOKING", url: "https://example.com/a-very-long-booking-address-that-does-not-break-anywhere-at-all/0123456789", label: "Booking page with the cancellation rules and check-in times" }],
          paidBy: LUKAS,
        },
        { category: "TRANSPORT", title: "Sleeper train", from: LONG_PLACE, to: "London Euston", start: [5, "21:05"], end: [6, "07:10"], cost: 125_000_000, currency: "IDR", status: "TO_BOOK" },
      ],
    },
    {
      name: "Yamanouchi and the Jigokudani Snow Monkey Park",
      region: "Nagano Prefecture",
      country: "Japan",
      countryCode: "JP",
      lat: 36.7447,
      lng: 138.4127,
      days: [6, 23],
      items: [
        { category: "ACCOMMODATION", title: "Ryokan with private onsen", start: [6, "15:00"], end: [23, "10:00"], cost: 9_750_000, status: "TO_BOOK" },
        { category: "ACTIVITY", title: "Private guided tour of Matsumoto Castle and the Kiso Valley post towns", start: [8, "09:00"], cost: 1_250_000, status: "BOOKED", payment: "TO_PAY" },
      ],
    },
  ],
};

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: e2eDatabaseUrl() }) });

async function main() {
  // No password, so nobody can log in as them
  await db.user.upsert({
    where: { email: LONG_NAME },
    update: {},
    create: { email: LONG_NAME, name: "Wilhelmina Featherstonehaugh-Cholmondeley Wolfeschlegelsteinhausenbergerdorff" },
  });
  const users = new Map((await db.user.findMany({ where: { email: { in: [LUKAS, SOPHIE, LONG_NAME] } } })).map((u) => [u.email, u.id]));
  await db.trip.deleteMany({ where: { slug: { endsWith: trip.slugSuffix } } });
  await createSeedTrip(db, trip, users, APPROX_RATES);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
