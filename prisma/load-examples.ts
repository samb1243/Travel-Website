// Loads the example trips shown on Explore (prisma/examples-data.ts), owned by
// the "Wayfold" account. Safe to run repeatedly: it replaces that account's
// trips and touches nobody else's. Run with:  npm run db:examples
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

async function main() {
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

  const deleted = await db.trip.deleteMany({ where: { ownerId: user.id } });
  if (deleted.count) console.log(`Removed ${deleted.count} existing example trips`);

  const users = new Map([[EXAMPLES_USER.email, user.id]]);
  for (const t of EXAMPLE_TRIPS) {
    const { trip, summary } = await createSeedTrip(db, t, users, rates);
    console.log(`✓ ${t.title}: ${summary.durationDays} days, ${summary.countryCodes.join("/")} → /t/${trip.slug}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
