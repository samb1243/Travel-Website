// Loads the example trips shown on Explore (prisma/examples-data.ts), owned by
// the "Wayfold" account. Safe to run repeatedly: it replaces that account's
// trips and touches nobody else's, and people who saved one still have it
// saved. Run with:  npm run db:examples
//
// The account has no password or Google login, so nobody can sign in to it,
// and its reminder and activity emails are off. On the live site, run it with
// the live DATABASE_URL set in your terminal (see GO-LIVE-CHECKLIST.md).

import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { APPROX_RATES } from "../src/lib/convert";
import { fetchLatestRates } from "../src/lib/rates-fetch";
import { EXAMPLE_TRIPS, EXAMPLES_USER } from "./examples-data";
import { createSeedTrip } from "./seed-lib";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

/** Where the trips are going, without the user name or password */
function target(): string {
  try {
    const { hostname, pathname } = new URL(process.env.DATABASE_URL!);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
    return `${hostname}${pathname}${local ? " (this computer, NOT the live site)" : ""}`;
  } catch {
    throw new Error("DATABASE_URL isn't a connection string. Copy it again from Neon.");
  }
}

async function main() {
  const where = target();
  console.log(`Loading into ${where}`);
  const settings = {
    name: EXAMPLES_USER.name,
    homeCurrency: EXAMPLES_USER.homeCurrency,
    emailReminders: false,
    activityEmails: false,
    showNamePublicly: true,
    defaultVisibility: "PUBLIC" as const,
  };
  const user = await db.user.upsert({
    where: { email: EXAMPLES_USER.email },
    update: settings,
    create: { ...settings, email: EXAMPLES_USER.email, emailVerified: true },
  });
  // No way in: drop any login or session that has somehow been attached.
  await db.account.deleteMany({ where: { userId: user.id } });
  await db.session.deleteMany({ where: { userId: user.id } });

  const rates = await fetchLatestRates()
    .then((r) => r.table)
    .catch(() => APPROX_RATES);

  // Replacing a trip would drop it from the lists of everyone who saved it, and
  // unlink their copies of it. Its slug stays the same, so remember and re-attach.
  const old = await db.trip.findMany({
    where: { ownerId: user.id },
    select: {
      slug: true,
      publishedAt: true,
      savedBy: { select: { userId: true, createdAt: true } },
      copies: { select: { id: true } },
    },
  });
  const before = new Map(old.map((t) => [t.slug, t]));

  const deleted = await db.trip.deleteMany({ where: { ownerId: user.id } });
  if (deleted.count) console.log(`Removed ${deleted.count} existing example trips`);

  const users = new Map([[EXAMPLES_USER.email, user.id]]);
  for (const t of EXAMPLE_TRIPS) {
    const { trip, summary } = await createSeedTrip(db, t, users, rates);
    const was = before.get(trip.slug);
    if (was) {
      // Explore lists the newest first, so a trip that was there already keeps its place
      await db.trip.update({ where: { id: trip.id }, data: { publishedAt: was.publishedAt } });
      await db.savedTrip.createMany({ data: was.savedBy.map((s) => ({ ...s, tripId: trip.id })) });
      await db.trip.updateMany({
        where: { id: { in: was.copies.map((c) => c.id) } },
        data: { copiedFromTripId: trip.id },
      });
    }
    console.log(`✓ ${t.title}: ${summary.durationDays} days, ${summary.countryCodes.join("/")} → /t/${trip.slug}`);
  }
  const count = await db.trip.count({ where: { ownerId: user.id } });
  console.log(`Done: ${count} example trips in ${where}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
