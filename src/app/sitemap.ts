import type { MetadataRoute } from "next";
import { getBuilds, getExplorations, getResources } from "@/lib/loaders";
import { absoluteUrl } from "@/lib/seo";

// Rebuilt hourly.
export const revalidate = 3600;

/**
 * Homepage, the legal pages, /explore and every exploration, /builds and
 * every build, and every resource page. Drafts never reach production, so
 * the loaders already leave them out. The old Deep Dive, Builder Log and
 * Insight Card URLs redirect (308) and are deliberately absent.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [explorations, builds, resources] = await Promise.all([getExplorations(), getBuilds(), getResources()]);
  const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

  const entries: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/") },
    { url: absoluteUrl("/privacy") },
    { url: absoluteUrl("/terms") },
    { url: absoluteUrl("/explore") },
    { url: absoluteUrl("/builds") },
  ];
  for (const { meta } of explorations) {
    entries.push({ url: absoluteUrl(`/explore/${meta.slug}`), lastModified: day(meta.updated ?? meta.published) });
  }
  for (const { meta, logs } of builds) {
    entries.push({ url: absoluteUrl(`/builds/${meta.slug}`), lastModified: day(logs[0]?.date ?? meta.started) });
  }
  // Resource pages come from published trails; none exist yet, so none are listed.
  const published = new Set(explorations.filter((e) => !e.meta.draft && e.trail).map((e) => e.meta.slug));
  for (const r of resources) {
    if (r.usages.some((u) => published.has(u.slug))) entries.push({ url: absoluteUrl(`/resources/${r.id}`) });
  }
  return entries;
}
