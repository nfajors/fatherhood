import { and, eq } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { collections, courses, themes, videos } from "@/lib/db/schema";
import { appUrl } from "@/lib/env";

// Built on request, not at build time (the build may not reach the database).
export const dynamic = "force-dynamic";

const PUBLIC_PAGES = [
  "/",
  "/pricing",
  "/start",
  "/academy",
  "/community",
  "/themes",
  "/collections",
  "/book",
  "/gift",
  "/fellows",
  "/for-organizations",
  "/terms",
  "/privacy",
  "/refunds",
  "/fellows/agreement",
];

/** Public pages, plus every published course, theme, collection and Community Voices video. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl().replace(/\/$/, "");
  const entries: MetadataRoute.Sitemap = PUBLIC_PAGES.map((path) => ({ url: `${base}${path === "/" ? "" : path}` }));
  try {
    const db = getDb();
    const [courseRows, themeRows, collectionRows, videoRows] = await Promise.all([
      db.select({ slug: courses.slug, updatedAt: courses.updatedAt }).from(courses).where(eq(courses.published, true)),
      db.select({ slug: themes.slug, updatedAt: themes.updatedAt }).from(themes).where(eq(themes.status, "active")),
      db.select({ slug: collections.slug, updatedAt: collections.updatedAt }).from(collections).where(eq(collections.published, true)),
      db
        .select({ id: videos.id, updatedAt: videos.updatedAt })
        .from(videos)
        .where(and(eq(videos.type, "community"), eq(videos.status, "approved"))),
    ]);
    for (const c of courseRows) entries.push({ url: `${base}/academy/${c.slug}`, lastModified: c.updatedAt });
    for (const t of themeRows) entries.push({ url: `${base}/themes/${t.slug}`, lastModified: t.updatedAt });
    for (const c of collectionRows) entries.push({ url: `${base}/collections/${c.slug}`, lastModified: c.updatedAt });
    for (const v of videoRows) entries.push({ url: `${base}/community/${v.id}`, lastModified: v.updatedAt });
  } catch (error) {
    // Without the database (e.g. during a build) the public pages are still listed.
    console.error("sitemap: content not listed", error instanceof Error ? error.message : error);
  }
  return entries;
}
