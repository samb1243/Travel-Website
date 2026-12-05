import { expect, signedInAs, test } from "./fixtures";

// Family link: Lukas makes one for his rail trip; someone at home opens it
// without logging in and sees the days, with no prices or booking details.

test.use({ storageState: signedInAs("lukas") });

test("a family link shows the itinerary to someone at home", async ({ page, browser, baseURL }) => {
  await page.goto("/dashboard");
  await page.getByRole("link", { name: /Two weeks by train/ }).first().click();
  await page.getByRole("button", { name: "Export" }).click();
  await page.getByRole("button", { name: "Make a family link" }).click();
  const link = await page.getByLabel("Your family link").inputValue();
  expect(link).toMatch(/\/f\/[A-Za-z0-9_-]{20,}$/);

  // Someone at home: a fresh browser, not logged in
  const home = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const view = await home.newPage();
  await view.goto(link);
  await expect(view.getByRole("heading", { name: "Two weeks by train: Amsterdam to Budapest" })).toBeVisible();
  await expect(view.getByText("Shared with you by Lukas Weber")).toBeVisible();
  await expect(view.getByText("Eurostar London → Amsterdam").first()).toBeVisible();
  const text = await view.locator("main").innerText();
  expect(text).not.toMatch(/€|EUR-QX4T9P/);

  // Turned off: the link stops working
  await page.getByRole("button", { name: "Turn off" }).click();
  await view.reload();
  await expect(view.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await home.close();
});
