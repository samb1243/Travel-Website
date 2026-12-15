import { expect, signedInAs, test } from "./fixtures";

// Feedback and bug reports: a public page that links to a Google Form (never
// opened here).

test("anyone can reach the feedback form, even logged out", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Feedback" }).click();
  await expect(page).toHaveURL(/\/feedback$/);
  await expect(page.getByRole("heading", { level: 1, name: "Feedback and bug reports" })).toBeVisible();

  const form = page.getByRole("link", { name: "Open the feedback form (opens Google Forms in a new tab)" });
  await expect(form).toHaveAttribute("href", "https://forms.gle/wayfold-test");
  await expect(form).toHaveAttribute("target", "_blank");
  await expect(form).toHaveAttribute("rel", "noopener noreferrer");
});

test.describe("logged in", () => {
  test.use({ storageState: signedInAs("sophie") });

  test("Profile links to the feedback page", async ({ page }) => {
    await page.goto("/profile");
    await page.getByRole("main").getByRole("link", { name: "Feedback and bug reports" }).click();
    await expect(page).toHaveURL(/\/feedback$/);
  });
});
