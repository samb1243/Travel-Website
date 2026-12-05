import type { Page } from "@playwright/test";
import { expect, signedInAs, test } from "./fixtures";

// Next.js keeps pages you've left in the document, hidden. If two of them used
// the same element id, a label could point at a hidden field (clicking it or a
// screen reader would find the wrong one). Every id must stay unique as you go.

test.use({ storageState: signedInAs("lukas") });

async function duplicateIds(page: Page) {
  return page.evaluate(() => {
    const seen = new Map<string, number>();
    for (const el of document.querySelectorAll("[id]")) seen.set(el.id, (seen.get(el.id) ?? 0) + 1);
    return [...seen].filter(([, n]) => n > 1).map(([id]) => id);
  });
}

test("ids stay unique while moving around the app", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Start a trip" }).or(page.getByRole("link", { name: "New trip" })).first().click();
  await expect(page.getByLabel("Trip name")).toBeVisible();

  // A trip, then each of its tabs, with the forms that share field names with "New trip"
  await page.getByRole("link", { name: "My trips" }).click();
  await page.getByRole("link", { name: /Two weeks by train/ }).first().click();
  await expect(page.getByRole("heading", { name: "Two weeks by train: Amsterdam to Budapest" })).toBeVisible();
  await page.getByRole("button", { name: "Add to whole trip" }).click();
  const form = page.getByRole("dialog");
  await expect(form).toBeVisible();
  expect(await duplicateIds(page)).toEqual([]);

  // The label finds the visible field, even with "New trip" (also a "title" field) hidden on the page
  const title = form.getByRole("textbox").first();
  const labelled = await title.evaluate((el: HTMLInputElement) => el.labels?.[0]?.control === el);
  expect(labelled).toBe(true);
  await page.keyboard.press("Escape");

  for (const tab of ["Itinerary", "Checklist", "Map", "Budget"]) {
    await page.getByRole("link", { name: tab, exact: true }).click();
    await expect(page.getByRole("link", { name: tab, exact: true })).toHaveAttribute("aria-current", "page");
    expect(await duplicateIds(page), `after opening ${tab}`).toEqual([]);
  }
  await page.getByRole("link", { name: "Profile" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Profile" })).toBeVisible();
  expect(await duplicateIds(page), "after Profile").toEqual([]);
  for (const setting of ["Edit profile", "Email and password", "Trip privacy", "Time and units"]) {
    await page.getByRole("link", { name: "Profile", exact: true }).first().click();
    await page.getByRole("link", { name: new RegExp(`^${setting}`) }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: setting })).toBeVisible();
    expect(await duplicateIds(page), `after ${setting}`).toEqual([]);
  }
});
