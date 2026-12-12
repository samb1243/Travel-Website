// What search engines may crawl (robots.txt) and the pages worth listing for
// them (sitemap.xml). Pure (unit-tested); src/app/robots.ts and
// src/app/sitemap.ts serve them.

import type { MetadataRoute } from "next";

/**
 * Planning pages, the API and private links stay out. Private links are also
 * unguessable and marked "noindex"; this saves crawlers asking. Shared trips
 * (/t/…) stay crawlable: public ones are meant to be found, and unlisted ones
 * carry "noindex" on the page itself.
 */
export const DISALLOWED = [
  "/api/",
  "/dashboard",
  "/profile",
  "/trips/",
  "/invite/",
  "/f/",
  "/cal/",
  "/documents/",
  "/unsubscribe",
  "/offline",
  "/reset-password",
] as const;

export function robotsFor(siteUrl: string): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...DISALLOWED] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}

/** Most search engines read up to 50,000 addresses per sitemap; stay well under */
export const MAX_SITEMAP_TRIPS = 5000;

const PAGES: { path: string; changeFrequency: "daily" | "weekly" | "monthly"; priority: number }[] = [
  { path: "", changeFrequency: "weekly", priority: 1 },
  { path: "/explore", changeFrequency: "daily", priority: 0.9 },
  { path: "/signup", changeFrequency: "monthly", priority: 0.5 },
  { path: "/partners", changeFrequency: "monthly", priority: 0.3 },
  { path: "/privacy", changeFrequency: "monthly", priority: 0.3 },
  { path: "/terms", changeFrequency: "monthly", priority: 0.3 },
];

/** The site's own pages, then every public trip (newest first) */
export function sitemapFor(siteUrl: string, trips: { slug: string; updatedAt: Date }[]): MetadataRoute.Sitemap {
  return [
    ...PAGES.map((p) => ({ url: `${siteUrl}${p.path}`, changeFrequency: p.changeFrequency, priority: p.priority })),
    ...trips.slice(0, MAX_SITEMAP_TRIPS).map((t) => ({
      url: `${siteUrl}/t/${encodeURIComponent(t.slug)}`,
      lastModified: t.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
