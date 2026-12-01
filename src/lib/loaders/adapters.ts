// Loader output → the prop types the UI kit components take.

import type { BuildData, BuildLog, Milestone } from "@/lib/build";
import type { SeriesStatus } from "@/components/library/StatusPill";
import { trailPreview, typeLabel, type ExperimentCardData, type ExplorationCardData, type OpenThreadData, type QuickQuestionData, type SourceCardData } from "@/lib/explore";
import type { Trail } from "@/lib/trail";
import { topicLabel } from "./topics";
import type { BuildEntry, BuildLogMeta, BuildStatus, ExperimentItem, ExplorationEntry, OpenThreadItem, QuickQuestion, ResourceEntry, Topic } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export const hrefs = {
  exploration: (slug: string) => `/explore/${slug}`,
  step: (slug: string, n: number) => `/explore/${slug}#step-${n}`,
  build: (slug: string) => `/builds/${slug}`,
  log: (build: string, n: number) => `/builds/${build}#log-${pad(n)}`,
};

const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

export function toExplorationCard({ meta, trail }: ExplorationEntry, topics: Topic[]): ExplorationCardData {
  const preview = trail ? trailPreview(trail) : { trailStart: [], moreSteps: 0, leadsTo: [] };
  return {
    slug: meta.slug,
    title: meta.title,
    topic: topicLabel(topics, meta.topic),
    minutes: meta.minutes,
    teaser: meta.teaser,
    tone: meta.tone,
    motif: meta.motif,
    thumbnail: meta.thumbnail,
    summary: trail?.summary ?? null,
    ...preview,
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
        return b ? [{ type: "build", title: `Build ${pad(b.meta.number)} · ${b.meta.title}`, href: hrefs.build(l.slug) }] : [];
      }
      const e = exp.get(l.slug);
      if (!e) return [];
      if (l.type === "exploration") return [{ type: "exploration", title: e.meta.title, href: hrefs.exploration(l.slug) }];
      const label = e.trail && l.step !== null ? stepLabel(e.trail, l.step) : null;
      return label ? [{ type: "step", title: `Step ${l.step} · ${label}`, href: hrefs.step(l.slug, l.step!) }] : [];
    });
    return links.length ? [{ slug: q.slug, question: q.question, hook: q.hook, links }] : [];
  });
}

export function toExperimentCard(item: ExperimentItem): ExperimentCardData {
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
      duration: null,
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
    duration: null,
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
    state: "done",
    highlight: log.highlight ?? undefined,
    expected: log.expected,
    happened: log.happened,
    broke: log.broke ?? undefined,
    href: hrefs.log(log.build, log.n),
  };
}

export function toBuildData(
  { meta, logs }: BuildEntry,
  ctx: { explorations: ExplorationEntry[]; topics: Topic[] },
): BuildData {
  const firstOpen = meta.milestones.findIndex((m) => !m.done);
  const milestones: Milestone[] = meta.milestones.map((m, i) => ({
    title: m.title,
    date: m.date,
    state: m.done ? "done" : i === firstOpen ? "next" : "planned",
    highlight: m.highlight ?? undefined,
  }));
  const exp = new Map(ctx.explorations.map((e) => [e.meta.slug, e]));
  return {
    number: meta.number,
    slug: meta.slug,
    title: meta.title,
    topic: topicLabel(ctx.topics, meta.topic),
    status: STATUS[meta.status],
    description: meta.description,
    milestones,
    latestLog: logs[0] ? toBuildLog(logs[0]) : null,
    explorations: meta.explorations.flatMap((slug) => {
      const e = exp.get(slug);
      return e ? [{ slug, title: e.meta.title, summary: e.trail?.summary }] : [];
    }),
  };
}
