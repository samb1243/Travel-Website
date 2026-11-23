import { expect, signedInAs, test } from "./fixtures";

// Packing: start a list from suggestions, tick things off, and see the
// group's shared things with who's bringing them (demo rail trip, as Sophie).

test.use({ storageState: signedInAs("sophie") });

test("start a packing list and share things with the group", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("link", { name: /Two weeks by train/ }).first().click();
  await page.getByRole("link", { name: "Checklist" }).click();
  await page.getByRole("tab", { name: "Packing" }).click();
  await expect(page).toHaveURL(/#packing$/);

  // The group's shared list from the demo data, with who brings what
  await expect(page.getByRole("heading", { name: "Shared with the group" })).toBeVisible();
  await expect(page.getByText("Sophie brings it")).toHaveCount(0); // it's her: "You're bringing it"
  await expect(page.getByText("You're bringing it")).toBeVisible();
  await expect(page.getByText("Lukas brings it")).toBeVisible();

  // Her own list, from suggestions for this trip
  await page.getByRole("button", { name: "Suggest a list" }).click();
  await expect(page.getByRole("checkbox", { name: "Packed: Passport or ID card" })).toBeVisible();
  await page.getByRole("checkbox", { name: "Packed: Passport or ID card" }).click();
  await expect(page.getByRole("checkbox", { name: "Packed: Passport or ID card" })).toHaveAttribute("aria-checked", "true");

  // Quick add with a quantity
  await page.getByLabel("Add something to pack").fill("Swimsuit x2");
  await page.getByLabel("Add something to pack").press("Enter");
  await expect(page.getByRole("checkbox", { name: "Packed: Swimsuit" })).toBeVisible();

  // Still there after a reload, and the view is remembered
  await page.reload();
  await expect(page.getByRole("tab", { name: "Packing" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("checkbox", { name: "Packed: Passport or ID card" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("listitem").filter({ hasText: "Swimsuit" })).toContainText("×2");
});
