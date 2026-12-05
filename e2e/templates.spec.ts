import { expect, signedInAs, test } from "./fixtures";

// Starting a new trip from one of your own (demo rail trip, as Lukas).

test.use({ storageState: signedInAs("lukas") });

test("start a new trip from a past one", async ({ page }) => {
  await page.goto("/trips/new");
  await page.getByRole("button", { name: "Start from a trip" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByText("Two weeks by train: Amsterdam to Budapest").click();
  await sheet.getByLabel("Name for the new trip").fill("Rail trip, take two");
  await sheet.getByLabel("When do you want to go? (optional)").fill("2028-06-01");
  await sheet.getByRole("button", { name: "Create trip" }).click();

  await expect(page.getByRole("heading", { name: "Rail trip, take two" })).toBeVisible();
  await expect(page.getByText(/1–14 Jun 2028/).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /Amsterdam/ }).first()).toBeVisible();

  // The shared packing list came along, into Lukas's own list
  await page.getByRole("link", { name: "Checklist" }).click();
  await page.getByRole("tab", { name: "Packing" }).click();
  await expect(page.getByRole("checkbox", { name: "Packed: First aid kit" })).toBeVisible();
});
