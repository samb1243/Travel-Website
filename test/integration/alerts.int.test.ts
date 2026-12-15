// Error alerts: one email per problem a day, a daily limit, and a separate
// email when the database itself is down.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sent = vi.hoisted(() => [] as { to: string; subject: string; text: string; idempotencyKey?: string }[]);
vi.mock("@/server/email", () => ({ sendEmail: async (m: (typeof sent)[number]) => void sent.push(m) }));

import { POST } from "@/app/api/errors/route";
import { db } from "@/lib/db";
import { reportError } from "@/server/alerts";
import type { NextRequest } from "next/server";

const page = { where: "/trips/[id]", doing: "showing a page" };
const clear = () => db.appRateLimit.deleteMany({ where: { OR: [{ key: { startsWith: "alert" } }, { key: "browser-errors" }] } });

beforeEach(async () => {
  sent.length = 0;
  vi.stubEnv("ALERT_EMAIL", "owner@example.com");
  vi.stubEnv("BETTER_AUTH_URL", "https://wayfold.example.com");
  await clear();
});
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await clear();
});

describe("reportError", () => {
  it("emails a problem once, even when it hits many people at once", async () => {
    await Promise.all(Array.from({ length: 8 }, () => reportError(new Error("Boom"), page)));
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: "owner@example.com", subject: "Wayfold error on /trips/[id]" });
    await reportError(new Error("Something else"), page);
    expect(sent).toHaveLength(2);
  });

  it("stops at the daily limit, and browsers can't use up the server's share", async () => {
    for (const w of "abcdefgh") await reportError(new Error(`Crash ${w}`), { ...page, browser: "Chrome on Windows" });
    expect(sent).toHaveLength(3);
    for (const w of "abcdefghijkl") await reportError(new Error(`Fault ${w}`), page);
    expect(sent).toHaveLength(10);
  });

  it("says so, once, when the database can't be reached", async () => {
    vi.spyOn(db, "$queryRaw").mockRejectedValue(new Error("Can't reach database server"));
    await reportError(new Error("Can't reach database server"), page);
    await reportError(new Error("Another"), page);
    expect(sent).toHaveLength(1);
    expect(sent[0].subject).toContain("can't reach its database");
    expect(sent[0].idempotencyKey).toMatch(/^database-down-\d+$/);
  });

  it("stays quiet when alerts are off", async () => {
    vi.stubEnv("ALERT_EMAIL", "off");
    await reportError(new Error("Boom"), page);
    expect(sent).toHaveLength(0);
  });
});

describe("POST /api/errors", () => {
  const body = { name: "TypeError", message: "x is undefined", stack: null, path: "/t/secret-trip" };
  const post = (data: unknown, origin: string | null = "https://wayfold.example.com") => {
    const json = JSON.stringify(data);
    return POST(
      new Request("https://wayfold.example.com/api/errors", {
        method: "POST",
        body: json,
        headers: { host: "wayfold.example.com", "content-length": String(json.length), ...(origin ? { origin } : {}) },
      }) as NextRequest,
    );
  };

  beforeEach(() => vi.stubEnv("NODE_ENV", "production"));

  it("passes on a crash from the site's own pages, without saying whose page", async () => {
    expect((await post(body)).status).toBe(204);
    expect(sent).toHaveLength(1);
    expect(sent[0].subject).toBe("Wayfold error on /t/[…]");
    expect(sent[0].text).not.toContain("secret-trip");
  });

  it("refuses other sites, rubbish and floods", async () => {
    expect((await post(body, "https://evil.example")).status).toBe(403);
    expect((await post(body, null)).status).toBe(403);
    expect((await post({ message: 1 })).status).toBe(400);
    expect((await post({ ...body, stack: "x".repeat(30_000) })).status).toBe(413);
    expect(sent).toHaveLength(0);
    const day = 24 * 60 * 60_000;
    await db.appRateLimit.create({ data: { key: "browser-errors", windowStart: BigInt(Math.floor(Date.now() / day) * day), count: 200 } });
    expect((await post(body)).status).toBe(429);
  });

  it("does nothing off the live site", async () => {
    vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
    expect((await post(body)).status).toBe(204);
    expect(sent).toHaveLength(0);
  });
});
