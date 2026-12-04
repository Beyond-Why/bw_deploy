// Loader output → the prop types the UI kit components take.

import type { BuildData, BuildLog } from "@/lib/build";
import type { SeriesStatus } from "@/components/library/StatusPill";
import { trailStepHref, trailTaste, typeLabel, type ClipCardData, type ExplorationCardData, type OpenThreadData, type QuickQuestionData, type SourceCardData } from "@/lib/explore";
import type { Trail } from "@/lib/trail";
import { topicLabel, topicTrailHeading } from "./topics";
import { relativeAge } from "@/lib/dates";
import type { BuildEntry, BuildLogMeta, BuildStatus, ClipItem, ExplorationEntry, OpenThreadItem, QuickQuestion, ResourceEntry, Topic } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export const hrefs = {
  exploration: (slug: string) => `/${slug}`,
  step: trailStepHref,
  build: (slug: string) => `/${slug}`,
  log: (build: string, n: number) => `/${build}#log-${pad(n)}`,
};

const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/** `today` is the request date (YYYY-MM-DD), for "3 days ago". */
export function toExplorationCard({ meta, trail }: ExplorationEntry, topics: Topic[], today: string): ExplorationCardData {
  return {
    slug: meta.slug,
    id: meta.id,
    title: meta.title,
    topic: topicLabel(topics, meta.topic),
    minutes: meta.minutes,
    age: relativeAge(meta.published, today),
    teaser: meta.teaser,
    tone: meta.tone,
    motif: meta.motif,
    thumbnail: meta.thumbnail,
    tint: meta.thumbnail ? meta.tint : null,
    summary: trail?.summary ?? null,
    taste: trail ? trailTaste(trail, meta.trailHeading ?? topicTrailHeading(topics, meta.topic)) : null,
    draft: meta.draft,
  };
}

/** A short label for one trail step, for "Find out in" links. */
export function stepLabel(trail: Trail, n: number): string | null {
  const s = trail.steps.find((x) => x.n === n);
  if (!s) return null;
  switch (s.kind) {
    case "experiment":
      return s.title;
    case "source":
    case "deadEnd": {
      const r = trail.resources.find((x) => x.key === s.resource);
      return `${typeLabel(r?.type)} · ${r?.title ?? s.resource}`;
    }
    default:
      return s.text;
  }
}

/** Resolves each link's title and href; links to missing content (a draft
 *  in production) are dropped, and so is a question left with none. */
const STEP_KIND: Record<Trail["steps"][number]["kind"], string> = {
  question: "A question",
  source: "A source",
  deadEnd: "A dead end",
  insight: "An insight",
  experiment: "Experiment",
  now: "Where I landed",
  openThread: "An open thread",
};

export function toQuickQuestions(
  questions: QuickQuestion[],
  ctx: { explorations: ExplorationEntry[]; builds: BuildEntry[] },
): QuickQuestionData[] {
  const exp = new Map(ctx.explorations.map((e) => [e.meta.slug, e]));
  const builds = new Map(ctx.builds.map((b) => [b.meta.slug, b]));
  return questions.flatMap((q) => {
    const links = q.links.flatMap((l): QuickQuestionData["links"] => {
      if (l.type === "build") {
        const b = builds.get(l.slug);
        if (!b) return [];
        const art = { thumbnail: b.meta.thumbnail, motif: b.meta.motif, tone: b.meta.tone };
        return [{ type: "build", title: b.meta.title, href: hrefs.build(l.slug), meta: `Build ${pad(b.meta.number)}`, art }];
      }
      const e = exp.get(l.slug);
      if (!e) return [];
      const art = { thumbnail: e.meta.thumbnail, motif: e.meta.motif, tone: e.meta.tone };
      if (l.type === "exploration") return [{ type: "exploration", title: e.meta.title, href: hrefs.exploration(l.slug), meta: `Exploration · ${e.meta.minutes} min`, art }];
      const step = e.trail && l.step !== null ? e.trail.steps.find((x) => x.n === l.step) : null;
      const label = e.trail && step ? stepLabel(e.trail, step.n) : null;
      if (!step || !label) return [];
      return [{ type: "step", title: `Step ${step.n} · ${label}`, href: hrefs.step(l.slug, step.n), meta: `${STEP_KIND[step.kind]} in that trail`, art }];
    });
    return links.length ? [{ slug: q.slug, question: q.question, hook: q.hook, links }] : [];
  });
}

export function toClipCard(item: ClipItem): ClipCardData {
  if (item.source === "trail") {
    const { exploration: e, step, media } = item;
    return {
      key: item.key,
      href: hrefs.step(e.slug, step.n),
      title: step.title,
      from: `Step ${step.n} · ${e.title}`,
      tone: e.tone,
      motif: e.motif,
      poster: media?.kind === "youtube" ? youtubeThumb(media.id) : media?.kind === "image" ? media.src : null,
      video: media?.kind === "youtube" || media?.kind === "video",
      duration: item.seconds,
    };
  }
  const { build: b, log, video } = item;
  return {
    key: item.key,
    href: hrefs.log(b.slug, log.n),
    title: log.title,
    from: `Log ${pad(log.n)} · ${b.title}`,
    tone: b.tone,
    motif: b.motif,
    poster: video.kind === "youtube" ? youtubeThumb(video.id) : null,
    video: true,
    duration: video.seconds,
  };
}

export function toSourceCard(r: ResourceEntry): SourceCardData {
  return { id: r.id, type: r.type, title: r.title, usedIn: r.usages.length };
}

export function toOpenThread(t: OpenThreadItem): OpenThreadData {
  return { key: t.key, text: t.text, openedBy: t.exploration };
}

const STATUS: Record<BuildStatus, SeriesStatus> = {
  active: "in-progress",
  shipped: "complete",
  planned: "planned",
  paused: "paused",
};

export function toBuildLog(log: BuildLogMeta): BuildLog {
  return {
    n: log.n,
    slug: log.slug,
    title: log.title,
    date: log.date,
    expected: log.expected ?? undefined,
    happened: log.happened ?? undefined,
    broke: log.broke ?? undefined,
    photo: log.photos[0],
    excerpt: log.excerpt || undefined,
    href: hrefs.log(log.build, log.n),
  };
}

export function toBuildData(
  { meta, logs }: BuildEntry,
  ctx: { explorations: ExplorationEntry[]; topics: Topic[] },
): BuildData {
  const exp = new Map(ctx.explorations.map((e) => [e.meta.slug, e]));
  return {
    number: meta.number,
    slug: meta.slug,
    title: meta.title,
    topic: topicLabel(ctx.topics, meta.topic),
    status: STATUS[meta.status],
    description: meta.description,
    milestones: meta.milestones.map((m) => ({ title: m.title, date: m.date, done: m.done })),
    logs: logs.map(toBuildLog),
    color: meta.color,
    draft: meta.draft,
    thumbnail: meta.thumbnail,
    thumbnailAlt: meta.thumbnailAlt,
    motif: meta.motif,
    tone: meta.tone,
    explorations: meta.explorations.flatMap((slug) => {
      const e = exp.get(slug);
      return e ? [{ slug, title: e.meta.title, summary: e.trail?.summary }] : [];
    }),
  };
}

/** A log's "Worth a look" entry, ready to render. */
export type LogRef =
  | { kind: "exploration"; key: string; href: string; title: string; meta: string; card: ExplorationCardData }
  | { kind: "resource"; key: string; href: string | null; title: string; source: string; icon: string };

const KEY_TYPE: Record<string, string> = { youtube: "video", isbn: "book", doi: "paper", arxiv: "paper", url: "article", note: "article" };

/** The public URL for a resource key, when the key alone says where it lives. */
export function keyUrl(key: string): string | null {
  const i = key.indexOf(":");
  const prefix = key.slice(0, i);
  const rest = key.slice(i + 1);
  switch (prefix) {
    case "youtube":
      return `https://www.youtube.com/watch?v=${rest}`;
    case "url":
      return /^https?:\/\//.test(rest) ? rest : `https://${rest}`;
    case "isbn":
      return `https://openlibrary.org/isbn/${rest}`;
    case "doi":
      return `https://doi.org/${rest}`;
    case "arxiv":
      return `https://arxiv.org/abs/${rest}`;
    default:
      return null;
  }
}

/** "YouTube", "espressif.com", "Book", "doi.org". */
function sourceLine(key: string, url: string | null): string {
  const prefix = key.slice(0, key.indexOf(":"));
  if (prefix === "youtube") return "YouTube";
  if (prefix === "isbn") return "Book";
  if (prefix === "note") return "A note";
  if (!url) return typeLabel(KEY_TYPE[prefix] as never) ?? "";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** A log's `refs:` resolved against trail resources and explorations
 *  (validation guarantees they exist; anything missing is dropped). */
export function toLogRefs(
  refs: BuildLogMeta["refs"],
  ctx: { resources: ResourceEntry[]; explorations: ExplorationEntry[]; topics: Topic[]; today: string },
): LogRef[] {
  const res = new Map(ctx.resources.map((r) => [r.key, r]));
  const exp = new Map(ctx.explorations.map((e) => [e.meta.slug, e]));
  return refs.flatMap((r): LogRef[] => {
    if (r.kind === "exploration") {
      const e = exp.get(r.slug);
      if (!e) return [];
      const card = toExplorationCard(e, ctx.topics, ctx.today);
      return [{ kind: "exploration", key: r.slug, href: hrefs.exploration(r.slug), title: e.meta.title, meta: `Exploration · ${card.minutes} min`, card }];
    }
    const known = r.kind === "key" ? res.get(r.key) : null;
    if (r.kind === "key" && !known) return [];
    const title = known?.title ?? (r.kind === "inline" ? r.title : r.key);
    const url = known?.url ?? (r.kind === "inline" ? r.url : null) ?? keyUrl(r.key);
    const type = known?.type ?? (r.kind === "inline" ? r.type : null) ?? KEY_TYPE[r.key.slice(0, r.key.indexOf(":"))] ?? "article";
    return [{ kind: "resource", key: r.key, href: url, title, source: sourceLine(r.key, url), icon: `src-${type}` }];
  });
}
