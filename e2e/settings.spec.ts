import { DEMO_PASSWORD, expect, queryOne, test } from "./fixtures";
import type { Page } from "@playwright/test";

// Profile: a grouped list of settings, each opening its own page. A new
// account each test, so nothing here changes the demo people other tests use.

async function signUp(page: Page, name: string) {
  const email = `${name.toLowerCase().replace(/\W+/g, "-")}-${Date.now()}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  // Sign-ups are limited to 3 in 10 seconds, and these tests make a few
  const limited = page.getByText("Too many attempts");
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.getByRole("button", { name: "Create account" }).click();
    await expect.poll(async () => page.url().includes("/dashboard") || (await limited.isVisible())).toBe(true);
    if (page.url().includes("/dashboard")) break;
    await page.waitForTimeout(10_000);
  }
  await expect(page).toHaveURL(/\/dashboard/);
  return email;
}

test("settings are grouped, and times and units change across the app", async ({ page }) => {
  await signUp(page, "Kim Units");
  await page.goto("/profile");
  for (const group of ["Your account", "Notifications", "Privacy", "Appearance", "Your data", "Help and about"]) {
    await expect(page.getByRole("heading", { name: group, exact: true })).toBeVisible();
  }
  const units = page.getByRole("link", { name: /Time and units/ });
  await expect(units).toContainText("24-hour, km");

  await units.click();
  await expect(page.getByRole("heading", { level: 1, name: "Time and units" })).toBeVisible();
  await page.getByText("12-hour", { exact: true }).click();
  await expect(page.getByRole("radio", { name: /12-hour/ })).toBeChecked();
  await page.getByText("Miles and °F", { exact: true }).click();
  await expect(page.getByRole("radio", { name: /Miles and °F/ })).toBeChecked();

  // Back on the list, it says what you picked
  await page.getByRole("link", { name: "Profile", exact: true }).first().click();
  await expect(page.getByRole("link", { name: /Time and units/ })).toContainText("12-hour, miles");

  // A public trip with an afternoon booking shows it with am/pm
  const { slug } = await queryOne<{ slug: string }>(
    `SELECT t.slug FROM "Trip" t JOIN "Item" i ON i."tripId" = t.id
     WHERE t.visibility = 'PUBLIC' AND i."allDay" = false AND EXTRACT(HOUR FROM i."startAt") >= 13 LIMIT 1`,
  );
  await page.goto(`/t/${slug}`);
  await expect(page.getByText(/\d{1,2}:\d{2} pm/).first()).toBeVisible();
});

test("new trips start the way you choose, and your name can stay off them", async ({ page, browser }) => {
  await signUp(page, "Jo Private");
  await page.goto("/profile/privacy");
  await page.getByText("Unlisted", { exact: true }).click();
  await expect(page.getByText("New trips start unlisted")).toBeVisible();
  const showName = page.getByRole("switch", { name: "Show my name on shared trips" });
  await showName.click();
  await expect(showName).toHaveAttribute("aria-checked", "false");
  await expect(page.getByText("by A Wayfold traveller")).toBeVisible();

  await page.goto("/trips/new");
  await page.getByLabel("Trip name").fill("Quiet week away");
  await page.getByText("Other", { exact: true }).click();
  await page.getByRole("button", { name: "Create trip" }).click();
  await expect(page.getByRole("heading", { name: "Quiet week away" })).toBeVisible();
  const { slug, visibility } = await queryOne<{ slug: string; visibility: string }>(
    `SELECT slug, visibility FROM "Trip" WHERE title = 'Quiet week away' ORDER BY "createdAt" DESC LIMIT 1`,
  );
  expect(visibility).toBe("UNLISTED");

  // Someone with the link sees the trip, but not who made it
  const visitor = await browser.newContext();
  const other = await visitor.newPage();
  await other.goto(`/t/${slug}`);
  await expect(other.getByText("by A Wayfold traveller").first()).toBeVisible();
  await expect(other.getByText("Jo Private")).toHaveCount(0);
  await visitor.close();
});

test("see where you're logged in, log another device out, and change your email", async ({ page, browser }) => {
  const email = await signUp(page, "Sam Devices");

  // The same account on a second device
  const laptop = await browser.newContext({ userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36" });
  const other = await laptop.newPage();
  await other.goto("/login");
  await other.getByLabel("Email").fill(email);
  await other.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await other.getByRole("button", { name: "Log in" }).click();
  await expect(other).toHaveURL(/\/dashboard/);

  await page.goto("/profile/devices");
  const devices = page.getByRole("listitem").filter({ hasText: /Logged in/ });
  await expect(devices).toHaveCount(2);
  await expect(devices.first()).toContainText("This device");
  await page.getByRole("button", { name: /Log out Chrome on Windows/ }).click();
  await expect(page.getByText("Logged out of that device")).toBeVisible();
  await expect(devices).toHaveCount(1);

  // That device has to log in again
  await other.goto("/dashboard");
  await expect(other).toHaveURL(/\/login/);
  await laptop.close();

  // Changing the email: a link goes to the new address first, and nothing changes until it's opened
  await page.goto("/profile/sign-in");
  await expect(page.getByText(email)).toBeVisible();
  await page.getByLabel("New email address").fill(`moved-${Date.now()}@example.com`);
  await page.getByRole("button", { name: "Send confirmation link" }).click();
  await expect(page.getByText(/Check moved-.* for a link to confirm it/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(`You log in with ${email}`)).toBeVisible();
});
