import type { MetadataRoute } from "next";
import { robotsFor } from "@/lib/seo";
import { siteUrl } from "@/server/unsubscribe";

export default function robots(): MetadataRoute.Robots {
  return robotsFor(siteUrl());
}
