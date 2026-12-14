import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";
import { withVerifiedSsl } from "@/lib/db-url";

// Reuse one client across hot reloads in development so we don't exhaust
// Postgres connections.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
  }
  const pool = new Pool({
    connectionString: withVerifiedSsl(connectionString),
    // Close idle connections quickly. On Vercel a function is frozen between
    // requests; a connection left idle across that pause may already have
    // been dropped by Neon's pooler, and reusing it fails at once with
    // "Authentication timed out" (08P01).
    idleTimeoutMillis: 5_000,
    // Give a Neon database that was paused for inactivity time to wake up,
    // rather than waiting forever.
    connectionTimeoutMillis: 15_000,
  });
  // A dropped idle connection must not take the whole server down
  pool.on("error", (err) => console.error("[db] idle connection error:", err.message));
  // On Vercel: closes idle connections before the function is frozen, so the
  // next request opens fresh ones (does nothing elsewhere)
  attachDatabasePool(pool);
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
