import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/env";

/** Search engines may read the public pages; members' and staff areas stay out. */
export default function robots(): MetadataRoute.Robots {
  const base = appUrl().replace(/\/$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/account", "/studio", "/learning", "/coach", "/discussions", "/org/", "/welcome", "/email/"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
