import { describe, expect, it } from "vitest";
import { DISALLOWED, MAX_SITEMAP_TRIPS, robotsFor, sitemapFor } from "./seo";

const SITE = "https://wayfold.example.com";

describe("robotsFor", () => {
  it("keeps planning pages and private links out, and points at the sitemap", () => {
    const robots = robotsFor(SITE);
    expect(robots.sitemap).toBe(`${SITE}/sitemap.xml`);
    for (const path of ["/dashboard", "/profile", "/trips/", "/api/", "/f/", "/invite/", "/cal/", "/documents/"]) {
      expect(DISALLOWED).toContain(path);
    }
    // Shared trips and Explore must stay crawlable
    expect(DISALLOWED.some((p) => "/t/abc".startsWith(p) || "/explore".startsWith(p))).toBe(false);
  });
});

describe("sitemapFor", () => {
  it("lists the site's pages, then public trips with when they changed", () => {
    const changed = new Date("2026-12-01T10:00:00Z");
    const map = sitemapFor(SITE, [{ slug: "lisbon-weekend-ab12", updatedAt: changed }]);
    expect(map[0].url).toBe(SITE);
    expect(map.map((e) => e.url)).toContain(`${SITE}/explore`);
    expect(map.at(-1)).toMatchObject({ url: `${SITE}/t/lisbon-weekend-ab12`, lastModified: changed });
    expect(map.some((e) => /\/(dashboard|profile|trips)/.test(e.url))).toBe(false);
  });

  it("stops at the limit", () => {
    const trips = Array.from({ length: MAX_SITEMAP_TRIPS + 10 }, (_, i) => ({ slug: `t-${i}`, updatedAt: new Date() }));
    expect(sitemapFor(SITE, trips).filter((e) => e.url.includes("/t/"))).toHaveLength(MAX_SITEMAP_TRIPS);
  });
});
