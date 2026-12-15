// Loads example users and trips. Safe to run repeatedly: it removes the demo
// users' trips and recreates them. Run with:  npm run db:seed

import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient } from "../src/generated/prisma/client";
import { APPROX_RATES } from "../src/lib/convert";
import { fetchLatestRates } from "../src/lib/rates-fetch";
import { DEMO_PASSWORD, SEED_TRIPS, SEED_USERS } from "./seed-data";
import { createSeedTrip } from "./seed-lib";

// The demo accounts share a published password, so never create them on a live site.
if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "yes") {
  console.error("Refusing to seed demo accounts with NODE_ENV=production (set ALLOW_DEMO_SEED=yes to override).");
  process.exit(1);
}

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

async function main() {
  const users = new Map<string, string>();
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  for (const u of SEED_USERS) {
    const user = await db.user.upsert({
      where: { email: u.email },
      update: { name: u.name, homeCurrency: u.homeCurrency },
      create: { ...u, emailVerified: true },
    });
    users.set(u.email, user.id);

    // Email + password login, stored the same way Better Auth does on sign-up.
    await db.account.deleteMany({ where: { userId: user.id, providerId: "credential" } });
    await db.account.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        providerId: "credential",
        accountId: user.id,
        password: passwordHash,
      },
    });
  }
  console.log(`Demo logins: ${SEED_USERS.map((u) => u.email).join(", ")} / password "${DEMO_PASSWORD}"`);

  // Live exchange rates for the demo trips' foreign-currency bookings (rough built-in ones offline)
  const rates = await fetchLatestRates()
    .then((r) => r.table)
    .catch(() => APPROX_RATES);

  const deleted = await db.trip.deleteMany({ where: { ownerId: { in: [...users.values()] } } });
  if (deleted.count) console.log(`Removed ${deleted.count} existing demo trips`);

  for (const t of SEED_TRIPS) {
    const { trip, summary } = await createSeedTrip(db, t, users, rates);
    console.log(
      `✓ ${t.title} [${t.visibility.toLowerCase()}]: ${t.stops.length} stops, ` +
        `${summary.durationDays} days, ${summary.countryCodes.join("/")}, ` +
        `${summary.totalCost} ${t.currency} → /t/${trip.slug}`,
    );
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
