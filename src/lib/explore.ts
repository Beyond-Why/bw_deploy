// Plain data the exploration UI components take. Built from trail.json and
// index.mdx frontmatter by the content loaders (step 3); the UI kit fills
// them from src/app/dev/kit/sample.ts.

import type { Resource, SourceType, Trail } from "./trail";

/** Background tone behind motif art (tokens --tone-*). */
export type Tone = "peri" | "sand" | "sage" | "clay";

/** Line drawings used when an exploration or experiment has no image.
 *  Drawn in src/components/explore/MotifArt.tsx. */
export type MotifName =
  | "path" | "orbit" | "arm" | "swarm" | "field"
  | "fork" | "spin" | "level" | "wave" | "latch";

export type TrailSummary = Trail["summary"];

/** One "turn" in the card's trail taste. */
export interface TasteTurn {
  n: number;
  kind: "deadEnd" | "experiment" | "source";
  text: string;
  /** A small grey line under it: "book · went deeper", "dead end", "experiment". */
  hint?: string;
}

/** The hovered card's taste of the trail. */
export interface TrailTaste {
  /** From the topic (topics.json trailHeading) or the exploration's frontmatter. */
  heading: string;
  /** Up to 3, in trail order. */
  turns: TasteTurn[];
  /** Steps not shown. */
  more: number;
  /** Open threads ("M questions still open"). */
  open: number;
}

export interface ExplorationCardData {
  slug: string;
  /** Permanent UUID, for the save button. */
  id: string;
  title: string;
  /** Topic label ("Physics"). */
  topic: string;
  minutes: number;
  /** "3 days ago", from the published date and the request date. */
  age: string;
  /** A few lines for the hovered card and the "New this week" card. */
  teaser: string;
  tone: Tone;
  motif: MotifName;
  /** Thumbnail image URL; when absent the motif art is drawn on the tone. */
  thumbnail?: string | null;
  /** Set on a photo card: its hover card takes this colour instead of the blurred thumbnail. */
  tint?: string | null;
  /** null when the exploration has no trail.json yet. */
  summary: TrailSummary | null;
  /** null without a trail.json: the hovered card leaves the section out. */
  taste: TrailTaste | null;
  /** Shown with a DRAFT pill (dev and previews only). */
  draft?: boolean;
}

/** The homepage's Clips row stays hidden until there are this many items with a video. */
export const CLIPS_MIN = 10;

/** "Clips": an experiment step or a build-log clip. */
export interface ClipCardData {
  /** Stable key: "<exploration slug>#step-<n>" or "<build slug>#log-<NN>". */
  key: string;
  /** /<slug>#trail-step-<n>, or the build log. */
  href: string;
  title: string;
  /** "Step 5 · <exploration title>" or "Log 02 · <build title>". */
  from: string;
  tone: Tone;
  motif: MotifName;
  /** Photo, video poster, or a YouTube thumbnail. */
  poster?: string | null;
  /** Seconds, when the media is a video and its length is known. */
  duration?: number | null;
  /** Set when the media is a video (YouTube or a clip), for the chip. */
  video?: boolean;
}

/** One authored quick question (src/content/questions/<slug>.md). */
export interface QuickQuestionData {
  slug: string;
  question: string;
  /** 2-3 lines that make the reader want the answer without giving it. */
  hook: string;
  links: QuickLink[];
}

/** A "Find out in" destination: a small card with art and a grey line. */
export interface QuickLink {
  type: "exploration" | "build" | "step";
  title: string;
  href: string;
  /** "Exploration · 9 min", "Experiment in that trail", "Build 01 · Robotics". */
  meta?: string;
  art?: { thumbnail: string | null; motif: MotifName; tone: Tone };
}

export interface SourceCardData {
  /** URL id for /resources/<id> (see CLAUDE.md, "Content model"). */
  id: string;
  type: SourceType;
  title: string;
  /** Number of trails that use it; the card is only shown when it's 2 or more. */
  usedIn: number;
}

export interface OpenThreadData {
  text: string;
  /** The exploration that opened it. */
  openedBy: { slug: string; title: string };
  /** Stable key for votes: "<exploration slug>#step-<n>". */
  key: string;
}

/** Every link to a trail step: the story's invisible <TrailStep n> anchor for
 *  now; step 6 makes it open the trail canvas on that node. */
export function trailStepHref(slug: string, n: number): string {
  return `/${slug}#trail-step-${n}`;
}

/** 48 → "0:48", 75 → "1:15". */
export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const TASTE_ORDER = { deadEnd: 0, experiment: 1, source: 2 } as const;

/** Up to `count` turns for the card: dead ends first, then experiments, then
 *  sources (never the question, an insight, "now" or an open thread), shown
 *  in trail order. */
export function trailTaste(trail: Pick<Trail, "steps" | "resources" | "summary"> & Partial<Pick<Trail, "links">>, heading: string, count = 3): TrailTaste {
  const byKey = new Map<string, Resource>(trail.resources.map((r) => [r.key, r]));
  // The label of the link into a step, when it's short enough for a hint.
  const via = (n: number) => {
    const label = trail.links?.find((l) => l.to === n)?.label;
    return label && label.length <= 12 ? ` · ${label}` : "";
  };
  const candidates = trail.steps.flatMap((s): TasteTurn[] => {
    if (s.kind === "source") {
      const r = byKey.get(s.resource);
      return [{ n: s.n, kind: s.kind, text: r?.title ?? s.resource, hint: `${typeLabel(r?.type).toLowerCase()}${via(s.n)}` }];
    }
    if (s.kind === "deadEnd") return [{ n: s.n, kind: s.kind, text: byKey.get(s.resource)?.title ?? s.resource, hint: "dead end" }];
    if (s.kind === "experiment") return [{ n: s.n, kind: s.kind, text: s.title, hint: "experiment" }];
    return [];
  });
  const turns = [...candidates]
    .sort((a, b) => TASTE_ORDER[a.kind] - TASTE_ORDER[b.kind] || a.n - b.n)
    .slice(0, count)
    .sort((a, b) => a.n - b.n);
  return { heading, turns, more: Math.max(0, trail.steps.length - turns.length), open: trail.summary.openThreads };
}

const TYPE_LABEL: Record<SourceType, string> = {
  video: "Video", article: "Article", book: "Book", paper: "Paper", podcast: "Podcast",
  conversation: "Conversation", tool: "Tool", course: "Course", datasheet: "Datasheet",
};

export function typeLabel(type: SourceType | undefined): string {
  return type ? TYPE_LABEL[type] : "Source";
}
