import "server-only";

import type { CompactItem } from "@/components/panel/ExplorePane";
import { getUserBookmarks } from "@/lib/bookmarks";
import { relativeAge } from "@/lib/dates";
import { allAliasKeys } from "@/lib/engagementAliases";
import { getBuilds, getExplorations, getTopics, hrefs, topicLabel, type BuildEntry, type ExplorationEntry } from "@/lib/loaders";
import { getUserReadingProgress } from "@/lib/readingProgress";
import { todayIso } from "@/lib/today";

type Entity = { kind: "exploration"; entry: ExplorationEntry } | { kind: "build"; entry: BuildEntry };

/** content_type:content_id → the exploration or build it is (old Deep Dive
 *  keys included, via engagementAliases). Drafts only where drafts show. */
async function resolver() {
  const [explorations, builds, topics] = await Promise.all([getExplorations(), getBuilds(), getTopics()]);
  const map = new Map<string, Entity>();
  for (const e of explorations) map.set(`exploration:${e.meta.id}`, { kind: "exploration", entry: e });
  for (const b of builds) map.set(`build:${b.meta.id}`, { kind: "build", entry: b });
  for (const a of allAliasKeys()) {
    const e = explorations.find((x) => x.meta.slug === a.slug);
    if (e) map.set(`${a.contentType}:${a.contentId}`, { kind: "exploration", entry: e });
  }
  const today = todayIso();
  const toItem = (x: Entity): CompactItem => {
    if (x.kind === "exploration") {
      const m = x.entry.meta;
      return {
        key: m.slug,
        href: hrefs.exploration(m.slug),
        title: m.title,
        meta: [topicLabel(topics, m.topic), `${m.minutes} min · ${relativeAge(m.published, today)}`],
        thumbnail: m.thumbnail,
        motif: m.motif,
        tone: m.tone,
        draft: m.draft,
      };
    }
    const m = x.entry.meta;
    return {
      key: m.slug,
      href: hrefs.build(m.slug),
      title: m.title,
      meta: [`Build ${String(m.number).padStart(2, "0")} · ${topicLabel(topics, m.topic)}`, `${m.status[0].toUpperCase()}${m.status.slice(1)}`],
      thumbnail: m.thumbnail,
      motif: m.motif,
      tone: m.tone,
      draft: m.draft,
    };
  };
  return { find: (type: string, id: string) => map.get(`${type}:${id}`), toItem };
}

/** The reader's saved explorations and builds, newest save first. */
export async function getSavedItems(userId: string): Promise<CompactItem[]> {
  const [{ find, toItem }, rows] = await Promise.all([resolver(), getUserBookmarks(userId)]);
  const seen = new Set<string>();
  const out: CompactItem[] = [];
  for (const r of rows) {
    const x = find(r.contentType, r.contentId);
    if (!x || seen.has(x.entry.meta.slug)) continue;
    seen.add(x.entry.meta.slug);
    out.push(toItem(x));
  }
  return out;
}

/** What the reader has started, most recent first, with the furthest
 *  progress per item (an old episode's progress counts for the Field). */
export async function getReadingItems(userId: string): Promise<(CompactItem & { progress: number })[]> {
  const [{ find, toItem }, rows] = await Promise.all([resolver(), getUserReadingProgress(userId)]);
  const bySlug = new Map<string, { item: CompactItem; progress: number; at: number }>();
  for (const r of rows) {
    const x = find(r.contentType, r.contentId);
    if (!x) continue;
    const slug = x.entry.meta.slug;
    const progress = r.completed ? 1 : r.scrollPercent;
    const at = new Date(r.lastReadAt).getTime();
    const cur = bySlug.get(slug);
    if (!cur) bySlug.set(slug, { item: toItem(x), progress, at });
    else bySlug.set(slug, { item: cur.item, progress: Math.max(cur.progress, progress), at: Math.max(cur.at, at) });
  }
  return [...bySlug.values()]
    .sort((a, b) => b.at - a.at)
    .map(({ item, progress }) => ({
      ...item,
      progress,
      meta: [item.meta[0], progress >= 1 ? "Finished" : `${Math.max(1, Math.round(progress * 100))}% read`],
    }));
}
