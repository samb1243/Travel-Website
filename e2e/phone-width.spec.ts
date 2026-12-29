import { execSync } from "node:child_process";
import type { Page } from "@playwright/test";
import { expect, queryOne, signedInAs, test } from "./fixtures";

// Nothing may be wider than a phone's screen: a single box that is makes the
// whole page scroll sideways. Checked at the narrowest phones still in use
// (320px) and a common size (390px), with an ordinary demo trip and one with a
// very long name, long places and prices in the millions (long-trip.ts).

const WIDTHS = [320, 390];
const LONG_NAME = "long-name-e2e@example.com";

test.beforeAll(() => {
  execSync("npx tsx e2e/long-trip.ts", { stdio: "pipe" });
});

// The other tests don't expect the extra trip on Explore or My trips
test.afterAll(async () => {
  await queryOne(`WITH t AS (DELETE FROM "Trip" WHERE slug LIKE '%long-e2e'), u AS (DELETE FROM "User" WHERE email = $1) SELECT 1 AS done`, [LONG_NAME]);
});

const trip = (slug: string) => queryOne<{ id: string; slug: string }>(`SELECT id, slug FROM "Trip" WHERE slug LIKE $1`, [slug]);

/** Opens the page at each width, waits for `ready` (something that's only there once it has loaded), and measures it. */
async function expectNoSidewaysScroll(page: Page, path: string, ready: string | RegExp) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(path);
    await expect(page.getByRole("main").getByText(ready).filter({ visible: true }).first()).toBeVisible();
    // Polled: parts of the page can still be streaming in
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), {
        message: `${path} is wider than a ${width}px screen, by this many pixels`,
        timeout: 3000,
      })
      .toBeLessThanOrEqual(0);
  }
}

test("public pages fit a phone's width", async ({ page }) => {
  await expectNoSidewaysScroll(page, "/", "Every trip, in one place.");
  await expectNoSidewaysScroll(page, "/explore", /Honeymoon by sleeper train/);
  await expectNoSidewaysScroll(page, "/login", "Password");
  await expectNoSidewaysScroll(page, "/signup", "Password");
  for (const slug of ["two-weeks-by-train%", "%long-e2e"]) {
    await expectNoSidewaysScroll(page, `/t/${(await trip(slug)).slug}`, "Copy this trip");
  }
});

test.describe("logged in", () => {
  test.use({ storageState: signedInAs("lukas") });

  test("My trips fits a phone's width", async ({ page }) => {
    await expectNoSidewaysScroll(page, "/dashboard", /Honeymoon by sleeper train/);
  });

  for (const [name, slug] of [
    ["an ordinary trip", "two-weeks-by-train%"],
    ["a trip with long names and large amounts", "%long-e2e"],
  ]) {
    test(`every page of ${name} fits a phone's width`, async ({ page }) => {
      const { id } = await trip(slug);
      await expectNoSidewaysScroll(page, `/trips/${id}`, "Whole trip");
      await expectNoSidewaysScroll(page, `/trips/${id}/itinerary`, "Day 1");
      await expectNoSidewaysScroll(page, `/trips/${id}/checklist`, "Still needs booking");
      await expectNoSidewaysScroll(page, `/trips/${id}/map`, /stop to stop/);
      await expectNoSidewaysScroll(page, `/trips/${id}/budget`, "Biggest costs");
      await expectNoSidewaysScroll(page, `/trips/${id}/edit`, "Trip name");
    });
  }
});
