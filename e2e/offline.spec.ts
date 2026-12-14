import { expect, signedInAs, test } from "./fixtures";

// Read-only offline: after visiting My trips, upcoming trips open with no connection.

test.use({ storageState: signedInAs("lukas") });

test("an upcoming trip opens offline", async ({ page, context }) => {
  await page.goto("/dashboard");
  // The first visit installs the service worker; the second saves the trips
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page.getByText(/saved for offline use/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/updated/)).toBeVisible({ timeout: 30_000 });

  const tripLink = page.getByRole("link", { name: /Two weeks by train/ }).first();
  const href = await tripLink.getAttribute("href");

  await context.setOffline(true);
  await page.goto(href!);
  await expect(page.getByRole("heading", { name: "Two weeks by train: Amsterdam to Budapest" })).toBeVisible();
  await expect(page.getByText(/offline/i).first()).toBeVisible();
  // With the confirmation numbers, for the border
  await expect(page.getByRole("button", { name: "Copy confirmation number EUR-QX4T9P" })).toBeVisible();

  // Its other tabs were saved too
  await page.goto(`${href}/checklist`);
  await expect(page.getByRole("checkbox").first()).toBeVisible();
  await context.setOffline(false);
});

test("a deleted trip is forgotten on this device", async ({ page }) => {
  const savedTrips = () =>
    page.evaluate(async () => {
      const cache = await caches.open("wayfold-pages-v1");
      const index = (await (await cache.match("/__offline-index"))?.json()) as { pages: Record<string, unknown> } | undefined;
      const pages = Object.keys(index?.pages ?? {});
      const cached = (await cache.keys()).map((r) => new URL(r.url).pathname);
      return { pages, cached };
    });

  // A new upcoming trip, saved for offline use
  await page.goto("/trips/new");
  await page.getByLabel("Trip name").fill("Gone tomorrow");
  await page.getByText("City break", { exact: true }).click();
  const soon = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel("Start").fill(soon);
  await page.getByLabel("End").fill(soon);
  await page.getByRole("button", { name: "Create trip" }).click();
  await page.waitForURL(/\/trips\/(?!new$)[a-z0-9]+$/);
  const tripPath = new URL(page.url()).pathname;

  await page.goto("/dashboard");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.getByRole("button", { name: "Update now" }).click();
  await expect(page.getByText(/updated just now/)).toBeVisible({ timeout: 30_000 });
  await expect.poll(async () => (await savedTrips()).cached).toContain(tripPath);

  // Deleted: gone from this device the next time My trips opens
  await page.goto(`${tripPath}/edit`);
  await page.getByRole("button", { name: "Delete trip" }).click();
  await page.getByRole("button", { name: "Delete for good" }).click();
  await page.waitForURL(/\/dashboard$/);
  await page.reload();
  await expect
    .poll(async () => {
      const { pages, cached } = await savedTrips();
      return [...pages, ...cached].filter((p) => p.startsWith(tripPath));
    }, { timeout: 30_000 })
    .toEqual([]);
  // Other trips stay saved
  expect((await savedTrips()).cached.some((p) => p.startsWith("/trips/"))).toBe(true);
});
