import { expect, signedInAs, test } from "./fixtures";

// Visa and entry notes: set your passport, follow the official advice link,
// tick checks per country, and find them again later. (Demo rail trip, as Sophie.)

test.use({ storageState: signedInAs("sophie") });

test("entry checklist per country", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("link", { name: /Two weeks by train/ }).first().click();
  await page.getByRole("link", { name: "Checklist" }).click();
  await page.getByRole("tab", { name: "Entry" }).click();

  // One card per country on the route, in order
  const headings = page.getByRole("tabpanel", { name: "Entry" }).getByRole("heading", { level: 2 });
  await expect(headings).toHaveText([/Netherlands/, /Germany/, /Czechia/, /Austria/, /Hungary/]);

  // With a passport set, each country links to that government's official advice
  await page.getByLabel("Passport you travel on").click();
  await page.getByRole("option", { name: /United Kingdom/ }).click();
  const netherlands = page.getByRole("region", { name: /Netherlands/ });
  await expect(netherlands.getByRole("link", { name: /Official advice for Netherlands/ })).toHaveAttribute("href", "https://www.gov.uk/foreign-travel-advice");

  await netherlands.getByRole("checkbox", { name: /Passport valid/ }).click();
  await netherlands.getByLabel("Your notes").fill("Passport expires 2031, fine.");
  await netherlands.getByRole("button", { name: "Save notes" }).click();
  await expect(page.getByText("Notes saved")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("tab", { name: "Entry" })).toHaveAttribute("aria-selected", "true");
  const again = page.getByRole("region", { name: /Netherlands/ });
  await expect(again.getByRole("checkbox", { name: /Passport valid/ })).toHaveAttribute("aria-checked", "true");
  await expect(again.getByLabel("Your notes")).toHaveValue("Passport expires 2031, fine.");
  await expect(again).toContainText("1/4");
});
