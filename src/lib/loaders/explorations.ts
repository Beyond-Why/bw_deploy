import path from "path";
import { cache } from "react";
import type { Trail } from "@/lib/trail";
import { thumbnailTint } from "./tint";
import { CONTENT_DIR, cardArt, mediaPath, isHiddenDraft, listDir, opt, readMatter, readText, readingMinutes, req, strings } from "./read";
import type { Exploration, ExplorationEntry } from "./types";

const DIR = path.join(CONTENT_DIR, "explorations");
/** Images live in public/explorations/<slug>/. */
const MEDIA_DIR = "explorations";

async function load(slug: string): Promise<Exploration | null> {
  const file = path.join(DIR, slug, "index.mdx");
  const parsed = await readMatter(file);
  if (!parsed || isHiddenDraft(parsed.data)) return null;
  const { data, content } = parsed;

  const art = cardArt(slug, data, MEDIA_DIR);
  const rawTrail = await readText(path.join(DIR, slug, "trail.json"));
  const trail = rawTrail === null ? null : (JSON.parse(rawTrail) as Trail);

  return {
    meta: {
      id: req(data, "id", file),
      slug,
      title: req(data, "title", file),
      topic: req(data, "topic", file),
      teaser: req(data, "teaser", file),
      published: req(data, "published", file),
      updated: opt(data, "updated"),
      description: opt(data, "description"),
      draft: data.draft === true,
      redirectFrom: strings(data.redirectFrom),
      seoTitle: opt(data, "seoTitle"),
      trailHeading: opt(data, "trailHeading"),
      keywords: strings(data.keywords),
      minutes: readingMinutes(content),
      ...art,
      tint: opt(data, "tint") ?? (art.thumbnail ? await thumbnailTint(art.thumbnail) : null),
      hero: mediaPath(opt(data, "hero"), slug, MEDIA_DIR),
      heroAlt: opt(data, "heroAlt"),
      heroFocus: opt(data, "heroFocus"),
    },
    source: content,
    trail,
  };
}

const loadAll = cache(async (): Promise<Exploration[]> => {
  const all = await Promise.all((await listDir(DIR, "dirs")).map(load));
  return all
    .filter((e): e is Exploration => e !== null)
    .sort((a, b) => b.meta.published.localeCompare(a.meta.published) || a.meta.slug.localeCompare(b.meta.slug));
});

/** Every exploration, newest first, without the MDX source. */
export async function getExplorations(): Promise<ExplorationEntry[]> {
  return (await loadAll()).map(({ meta, trail }) => ({ meta, trail }));
}

/** Meta, MDX source and trail (null when there's no trail.json yet). */
export async function getExploration(slug: string): Promise<Exploration | null> {
  return (await loadAll()).find((e) => e.meta.slug === slug) ?? null;
}
