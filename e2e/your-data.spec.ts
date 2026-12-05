import { readFile } from "node:fs/promises";
import { DEMO_PASSWORD, expect, test } from "./fixtures";

// Your data: the privacy policy and terms are public, and anyone can download
// everything about them and delete their account. (A new account each run.)

test("download your data, then delete your account", async ({ page }) => {
  const email = `leaving-${Date.now()}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("Your name").fill("Alex Leaving");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  // Download: Profile → Download or delete
  await page.goto("/profile");
  await page.getByRole("link", { name: "Download or delete" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Download or delete" })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download your data" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^wayfold-data-\d{4}-\d{2}-\d{2}\.json$/);
  const data = JSON.parse(await readFile((await file.path())!, "utf8"));
  expect(data.account.email).toBe(email);
  expect(data.account.termsAcceptedAt).toBeTruthy();

  // Delete: only once the email is typed
  await page.getByRole("button", { name: "Delete account" }).click();
  const dialog = page.getByRole("alertdialog");
  const confirm = dialog.getByRole("button", { name: "Delete my account" });
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel(/Type .* to confirm/).fill(email);
  await confirm.click();
  await expect(page.getByText("Your account is deleted.")).toBeVisible();
  await expect(page).toHaveURL(/\/$/);

  // Gone: it can't log in any more
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText(/don't match/)).toBeVisible();
});

test("privacy policy and terms are public, linked from every page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Legal" }).getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Services that handle data for us" })).toBeVisible();
  await page.getByRole("navigation", { name: "Legal" }).getByRole("link", { name: "Terms" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Terms of use" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Credits and open-source licences" })).toBeVisible();
});

test("a tip link in the footer, opening the tip site in a new tab", async ({ page }) => {
  await page.goto("/");
  const tip = page.getByRole("contentinfo").getByRole("link", { name: /Support Wayfold/ });
  await expect(tip).toHaveAttribute("href", "https://ko-fi.com/wayfold-test");
  await expect(tip).toHaveAttribute("target", "_blank");
  await expect(tip).toHaveAccessibleName("Support Wayfold (opens Ko-fi in a new tab)");
});
