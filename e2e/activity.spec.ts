import { expect, signedInAs, test } from "./fixtures";

// Planning together: the Activity panel says who changed what, and bookings
// have comments. (Demo rail trip, as Sophie; the demo has two comments.)

test.use({ storageState: signedInAs("sophie") });

test("see the group's activity and comment on a booking", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("link", { name: /Two weeks by train/ }).first().click();

  // Lukas's comment is news to Sophie
  // The header button, named "Activity" or "Activity 2 new" (not cards for activities)
  const activity = page.getByRole("button", { name: /^Activity( \d+\+? new)?$/ });
  await expect(activity).toContainText("new");
  await activity.click();
  const panel = page.getByRole("dialog", { name: "Activity" });
  await expect(panel.getByText(/Lukas\s+commented on\s+Eurostar London → Amsterdam/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(activity).not.toContainText("new");

  // The booking card shows its comments; open it and reply
  const card = page.getByRole("button", { name: /Eurostar London → Amsterdam/ }).first();
  await expect(card).toContainText("2 comments");
  await card.click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("Done: seats 61 and 62 in coach 9.")).toBeVisible();
  await sheet.getByLabel("Write a comment").fill("Perfect, thanks!");
  await sheet.getByRole("button", { name: "Post comment" }).click();
  await expect(sheet.getByText("Perfect, thanks!")).toBeVisible();
});
