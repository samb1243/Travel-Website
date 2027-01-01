import { execSync } from "node:child_process";
import { e2eDatabaseUrl } from "./database";
import { expect, queryOne, test } from "./fixtures";

// The signpost on the home page points at Wayfold's own trips, other ones each
// time the page loads. Those trips aren't in the demo data, so load them here.

const EXAMPLES = "examples@wayfold.site";
const loadExamples = () =>
  execSync("npx tsx prisma/load-examples.ts", { env: { ...process.env, DATABASE_URL: e2eDatabaseUrl() }, stdio: "pipe" });

test.describe.configure({ mode: "serial" });
test.beforeAll(loadExamples);
// The other tests don't expect these trips on Explore
test.afterAll(async () => {
  await queryOne(`WITH u AS (DELETE FROM "User" WHERE email = $1) SELECT 1 AS done`, [EXAMPLES]);
});

test("the home page signs lead to Wayfold's trips, and change on reload", async ({ page }) => {
  const signs = page.getByRole("list", { name: "Trips to explore" }).getByRole("link");
  // The server may still remember that there were no trips, for a few seconds
  await expect(async () => {
    await page.goto("/");
    await expect(signs).toHaveCount(3, { timeout: 1000 });
  }).toPass({ timeout: 45_000 });

  const seen = new Set<string>();
  for (let i = 0; i < 6; i++) {
    await page.reload();
    await expect(signs).toHaveCount(3);
    const hrefs = await signs.evaluateAll((links) => links.map((a) => a.getAttribute("href")!));
    expect(new Set(hrefs).size).toBe(3);
    hrefs.forEach((h) => seen.add(h));
  }
  expect(seen.size).toBeGreaterThan(3);
  for (const href of seen) {
    const { email, visibility } = await queryOne<{ email: string; visibility: string }>(
      `SELECT u.email, t.visibility FROM "Trip" t JOIN "User" u ON u.id = t."ownerId" WHERE t.slug = $1`,
      [href.replace("/t/", "")],
    );
    expect([email, visibility]).toEqual([EXAMPLES, "PUBLIC"]);
  }

  // The whole board is the link: tap the first one and land on that trip
  const title = (await signs.first().locator("span").first().textContent())!;
  const box = (await signs.first().boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  await signs.first().click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
});

test("a new example trip links to where you book it", async ({ page }) => {
  const { slug } = await queryOne<{ slug: string }>(`SELECT slug FROM "Trip" WHERE slug LIKE 'vietnam-from-hanoi%'`);
  await page.goto(`/t/${slug}`);
  await expect(page.getByRole("link", { name: /Book at Vietnam Railways/ }).first()).toHaveAttribute("href", "https://dsvn.vn/");
});

test("loading the example trips again keeps people's saves and copies", async () => {
  const { id, slug } = await queryOne<{ id: string; slug: string }>(`SELECT id, slug FROM "Trip" WHERE slug LIKE 'morocco-%'`);
  await queryOne(
    `INSERT INTO "SavedTrip" ("userId", "tripId") SELECT id, $1 FROM "User" WHERE email = 'sophie@example.com' RETURNING "tripId"`,
    [id],
  );
  const copy = await queryOne<{ id: string }>(
    `UPDATE "Trip" SET "copiedFromTripId" = $1 WHERE id = (SELECT t.id FROM "Trip" t JOIN "User" u ON u.id = t."ownerId" WHERE u.email = 'lukas@example.com' AND t."copiedFromTripId" IS NULL ORDER BY t.id LIMIT 1) RETURNING id`,
    [id],
  );

  loadExamples();

  const now = await queryOne<{ id: string; savers: string; copies: string[] }>(
    `SELECT t.id, (SELECT string_agg(u.email, ',') FROM "SavedTrip" s JOIN "User" u ON u.id = s."userId" WHERE s."tripId" = t.id) AS savers,
            ARRAY(SELECT c.id FROM "Trip" c WHERE c."copiedFromTripId" = t.id) AS copies
     FROM "Trip" t WHERE t.slug = $1`,
    [slug],
  );
  expect(now.id).not.toBe(id);
  expect(now.savers).toBe("sophie@example.com");
  expect(now.copies).toEqual([copy.id]);
});
