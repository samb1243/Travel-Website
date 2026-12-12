import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { MAX_SITEMAP_TRIPS, sitemapFor } from "@/lib/seo";
import { siteUrl } from "@/server/unsubscribe";

// Public trips only: never unlisted or private ones. Read when asked for (not
// at build time), so newly published trips show up.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const trips = await db.trip.findMany({
    where: { visibility: "PUBLIC" },
    orderBy: { publishedAt: { sort: "desc", nulls: "last" } },
    take: MAX_SITEMAP_TRIPS,
    select: { slug: true, updatedAt: true },
  });
  return sitemapFor(siteUrl(), trips);
}
