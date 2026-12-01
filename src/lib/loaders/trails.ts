// Things gathered from every trail.json (and build logs): resources,
// experiments ("On the bench") and open threads.

import { cache } from "react";
import { getBuilds } from "./builds";
import { getExplorations } from "./explorations";
import { youtubeId } from "./read";
import { resourceId } from "./resourceId";
import type { ExperimentItem, OpenThreadItem, ResourceEntry } from "./types";

/** Every resource across all trails, deduped by key; most-used first. */
export const getResources = cache(async (): Promise<ResourceEntry[]> => {
  const byKey = new Map<string, ResourceEntry>();
  for (const { meta, trail } of await getExplorations()) {
    if (!trail) continue;
    for (const r of trail.resources) {
      if (!byKey.has(r.key)) byKey.set(r.key, { ...r, id: resourceId(r.key), usages: [] });
    }
    for (const s of trail.steps) {
      if (s.kind !== "source" && s.kind !== "deadEnd") continue;
      const entry = byKey.get(s.resource);
      if (!entry) continue;
      let usage = entry.usages.find((u) => u.slug === meta.slug);
      if (!usage) entry.usages.push((usage = { slug: meta.slug, title: meta.title, steps: [] }));
      usage.steps.push(s.n);
    }
  }
  return [...byKey.values()].sort((a, b) => b.usages.length - a.usages.length || a.title.localeCompare(b.title));
});

export async function getResource(id: string): Promise<ResourceEntry | null> {
  return (await getResources()).find((r) => r.id === id) ?? null;
}

const IMAGE = /\.(jpe?g|png|webp|avif|gif)$/i;
const VIDEO = /\.(mp4|webm|mov)$/i;

/** Bare file names in a trail's media are served from public/explorations/<slug>/. */
function resolveMedia(slug: string, media: string | undefined): Extract<ExperimentItem, { source: "trail" }>["media"] {
  if (!media) return null;
  const yt = youtubeId(media);
  if (yt) return { kind: "youtube", ...yt, url: media };
  const src = /^(https?:)?\//.test(media) ? media : `/explorations/${slug}/${media}`;
  if (IMAGE.test(media)) return { kind: "image", src };
  if (VIDEO.test(media)) return { kind: "video", src };
  return null;
}

/** Every experiment step in every trail, plus build logs that have a video; newest first. */
export const getExperiments = cache(async (): Promise<ExperimentItem[]> => {
  const items: ExperimentItem[] = [];
  for (const { meta, trail } of await getExplorations()) {
    if (!trail) continue;
    for (const step of trail.steps) {
      if (step.kind !== "experiment") continue;
      items.push({
        source: "trail",
        key: `${meta.slug}#step-${step.n}`,
        date: meta.updated ?? meta.published,
        exploration: { slug: meta.slug, title: meta.title, thumbnail: meta.thumbnail, thumbnailAlt: meta.thumbnailAlt, motif: meta.motif, tone: meta.tone },
        step,
        media: resolveMedia(meta.slug, step.media?.[0]),
        seconds: step.duration ?? null,
      });
    }
  }
  for (const { meta, logs } of await getBuilds()) {
    for (const log of logs) {
      if (!log.video) continue;
      items.push({
        source: "log",
        key: `${meta.slug}#log-${String(log.n).padStart(2, "0")}`,
        date: log.date,
        build: { slug: meta.slug, title: meta.title, number: meta.number, thumbnail: meta.thumbnail, thumbnailAlt: meta.thumbnailAlt, motif: meta.motif, tone: meta.tone },
        log,
        video: log.video,
      });
    }
  }
  return items.sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key));
});

/** Every open thread, with the exploration that opened it. */
export const getOpenThreads = cache(async (): Promise<OpenThreadItem[]> => {
  const out: OpenThreadItem[] = [];
  for (const { meta, trail } of await getExplorations()) {
    for (const s of trail?.steps ?? []) {
      if (s.kind !== "openThread") continue;
      out.push({ key: `${meta.slug}#step-${s.n}`, n: s.n, text: s.text, next: s.next, exploration: { slug: meta.slug, title: meta.title } });
    }
  }
  return out;
});
