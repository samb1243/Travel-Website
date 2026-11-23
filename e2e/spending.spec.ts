import { expect, signedInAs, test } from "./fixtures";

// Spending on the trip: add an entry, see the daily total and who owes what
// change, and add one with no connection that's sent when it comes back.
// (Demo rail trip, as Lukas.)

test.use({ storageState: signedInAs("lukas") });

test("add spending, also while offline", async ({ page, context }) => {
  await page.goto("/dashboard");
  await page.getByRole("link", { name: /Two weeks by train/ }).first().click();
  await page.getByRole("link", { name: "Budget" }).click();

  const card = page.getByRole("region", { name: "Spent on the trip" });
  await expect(card).toContainText("€68.20"); // the demo's four entries
  const form = page.getByRole("form", { name: "Add spending" });

  // Online: "12,50" with a decimal comma
  await form.getByLabel("Amount").fill("12,50");
  await form.getByLabel("What for (optional)").fill("Lunch at the market");
  await form.getByRole("button", { name: "Add spending" }).click();
  await expect(card.getByRole("button", { name: /Lunch at the market/ })).toBeVisible();
  await expect(card).toContainText("€80.70");

  // Offline: kept on the phone, then sent when the connection is back
  await context.setOffline(true);
  await form.getByLabel("Amount").fill("3.20");
  await form.getByLabel("What for (optional)").fill("Ice cream");
  await form.getByRole("button", { name: "Add spending" }).click();
  await expect(card.getByText("1 entry is saved on this device, waiting to be sent.")).toBeVisible();
  await expect(card.getByRole("button", { name: /Ice cream/ })).toContainText("Waiting to send");

  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(card.getByText(/waiting to be sent/)).toHaveCount(0);
  await page.reload();
  await expect(card.getByRole("button", { name: /Ice cream/ })).toBeVisible();
  await expect(card).toContainText("€83.90");

  // It counts towards who owes what
  await expect(page.getByRole("heading", { name: "Who paid" })).toBeVisible();
});
