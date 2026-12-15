// The Monday numbers email: counts the right week, leaves out the example
// trips' account, goes out once, and can't stop the reminders.

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET as cronRoute } from "@/app/api/cron/reminders/route";
import { EXAMPLES_EMAIL } from "@/lib/brand";
import { countWeek, runWeeklyStats } from "@/server/weekly-stats";
import { db, makeTrip, makeUser } from "./helpers";

const sent = vi.hoisted(() => [] as { to: string; subject: string; text: string }[]);
vi.mock("@/server/email", () => ({ emailConfigured: () => false, sendEmail: async (m: (typeof sent)[number]) => void sent.push(m) }));

// A week far from other test files' data
const FROM = new Date("2032-03-08T00:00:00Z");
const UNTIL = new Date("2032-03-15T00:00:00Z");
const MONDAY = new Date("2032-03-15T07:20:00Z");
const mine = () => sent.filter((e) => e.to === "stats@example.com");
const made: string[] = [];

async function person(createdAt: string, email?: string) {
  const user = await makeUser("Stat");
  made.push(user.id);
  await db.user.update({ where: { id: user.id }, data: { createdAt: new Date(createdAt), ...(email && { email }) } });
  return user;
}
async function tripFor(ownerId: string, visibility: "PRIVATE" | "PUBLIC", createdAt: string) {
  const { trip } = await makeTrip(ownerId, visibility);
  await db.trip.update({ where: { id: trip.id }, data: { createdAt: new Date(createdAt) } });
}

beforeEach(() => {
  sent.length = 0;
  vi.stubEnv("ALERT_EMAIL", "stats@example.com");
});
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
  await db.user.deleteMany({ where: { id: { in: made.splice(0) } } });
  await db.appRateLimit.deleteMany({ where: { key: { startsWith: "weekly-stats:" } } });
});

it("counts the week's accounts and trips, without the example account", async () => {
  const before = await countWeek(FROM, UNTIL);
  const a = await person("2032-03-08T00:00:00Z");
  await person("2032-03-14T23:59:00Z");
  await person("2032-03-07T23:59:00Z"); // the week before
  await person("2032-03-15T00:00:00Z"); // too late: next Monday's email
  const examples = await person("2032-03-10T12:00:00Z", EXAMPLES_EMAIL);
  await tripFor(a.id, "PUBLIC", "2032-03-09T12:00:00Z");
  await tripFor(a.id, "PRIVATE", "2032-03-10T12:00:00Z");
  await tripFor(examples.id, "PUBLIC", "2032-03-10T12:00:00Z");

  const s = await countWeek(FROM, UNTIL);
  expect(s).toMatchObject({ newAccounts: 2, newAccountsBefore: 1, newTrips: 2 });
  expect(s.accounts - before.accounts).toBe(3);
  expect(s.accountsWithTrips - before.accountsWithTrips).toBe(1);
  expect(s.trips - before.trips).toBe(2);
  expect(s.publicTrips - before.publicTrips).toBe(1);
});

it("is sent once on Mondays, with no names or email addresses", async () => {
  const user = await person("2032-03-10T12:00:00Z");
  const runs = await Promise.all([runWeeklyStats(MONDAY), runWeeklyStats(MONDAY)]);
  expect(runs.sort()).toEqual([false, true]);
  expect(mine()).toHaveLength(1);
  expect(mine()[0].subject).toContain("1 new account,");
  expect(mine()[0].text).not.toContain(user.email);
  expect(await runWeeklyStats(new Date("2032-03-16T07:20:00Z"))).toBe(false);
});

it("is sent by the daily job, and a problem with it doesn't stop the reminders", async () => {
  vi.stubEnv("CRON_SECRET", "s3cret");
  vi.useFakeTimers({ now: MONDAY, toFake: ["Date"] });
  const run = () => cronRoute(new Request("http://localhost/api/cron/reminders", { headers: { authorization: "Bearer s3cret" } }));
  expect(await (await run()).json()).toMatchObject({ weeklyStats: true });
  expect(mine()).toHaveLength(1);

  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(db.user, "count").mockRejectedValue(new Error("Boom"));
  const res = await run();
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ weeklyStats: false, emails: expect.any(Number) });
});
