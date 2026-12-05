import { expect, signedInAs, test } from "./fixtures";

// Partner (affiliate) links: on things still to book without a booking link of
// their own, a search on a partner site, marked as an ad. (Demo rail trip, as Sophie.)

test.use({ storageState: signedInAs("sophie") });

test("partner links on things still to book", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("link", { name: /Two weeks by train/ }).first().click();
  await page.getByRole("link", { name: "Checklist" }).click();

  // The Danube cruise has no booking link: a GetYourGuide search for Budapest
  const cruise = page.getByRole("listitem").filter({ hasText: "Danube evening cruise" });
  const partner = cruise.getByRole("link", { name: /Find things to do on GetYourGuide/ });
  await expect(partner).toHaveAttribute("rel", "sponsored noopener noreferrer");
  const href = new URL((await partner.getAttribute("href"))!);
  expect(href.hostname).toBe("www.getyourguide.com");
  expect(href.searchParams.get("q")).toBe("Budapest, Hungary");

  // The Prague hotel has its own booking link: that's shown, not a partner one
  const hotel = page.getByRole("listitem").filter({ hasText: "Hotel near Old Town Square" });
  await expect(hotel.getByRole("link", { name: /Booking/ })).toHaveCount(1);
  await expect(hotel.getByRole("link", { name: /on Booking\.com/ })).toHaveCount(0);

  // Said once what the links are, with a page explaining them
  await page.getByRole("link", { name: "About partner links" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Partner links" })).toBeVisible();
});

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("the partner links page is public", async ({ page }) => {
    await page.goto("/partners");
    await expect(page).toHaveURL(/\/partners$/);
    await expect(page.getByRole("heading", { name: "What they never do" })).toBeVisible();
  });
});
