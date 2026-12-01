// Plain data the exploration UI components take. Built from trail.json and
// index.mdx frontmatter by the content loaders (step 3); the UI kit fills
// them from src/app/dev/kit/sample.ts.

import type { Resource, SourceType, Step, Trail } from "./trail";

/** Background tone behind motif art (tokens --tone-*). */
export type Tone = "peri" | "sand" | "sage" | "clay";

/** Line drawings used when an exploration or experiment has no image.
 *  Drawn in src/components/explore/MotifArt.tsx. */
export type MotifName =
  | "path" | "orbit" | "arm" | "swarm" | "field"
  | "fork" | "spin" | "level" | "wave" | "latch";

export type TrailSummary = Trail["summary"];

/** One line in the hover card's "How the trail starts". */
export interface TrailPreviewStep {
  kind: Step["kind"];
  /** Set for source and dead-end steps, to pick the source-type icon. */
  sourceType?: SourceType;
  text: string;
}

export interface ExplorationCardData {
  slug: string;
  title: string;
  topic: string;
  minutes: number;
  /** One line for the hover card and the "New this week" card. */
  teaser: string;
  tone: Tone;
  motif: MotifName;
  /** Thumbnail image URL; when absent the motif art is drawn on the tone. */
  thumbnail?: string | null;
  /** null when the exploration has no trail.json yet. */
  summary: TrailSummary | null;
  /** The first steps after the question, for the hover card. */
  trailStart: TrailPreviewStep[];
  /** Steps after the question that trailStart doesn't show. */
  moreSteps: number;
  /** Open-thread texts ("Leads to"). */
  leadsTo: string[];
}

export interface ExperimentCardData {
  /** Stable key: "<exploration slug>#step-<n>" or "<build slug>#log-<NN>". */
  key: string;
  /** /explore/<slug>?view=trail#step-<n>, or the build log. */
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
  links: { type: "exploration" | "build" | "step"; title: string; href: string }[];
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

/** Every link to a trail step goes to the trail view, which always has every step. */
export function trailStepHref(slug: string, n: number): string {
  return `/explore/${slug}?view=trail#step-${n}`;
}

/** 48 → "0:48", 75 → "1:15". */
export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The first `count` steps after the question, for the hover card. */
export function trailPreview(
  trail: Pick<Trail, "steps" | "resources">,
  count = 3,
): { trailStart: TrailPreviewStep[]; moreSteps: number; leadsTo: string[] } {
  const byKey = new Map<string, Resource>(trail.resources.map((r) => [r.key, r]));
  const afterQuestion = trail.steps.filter((s, i) => !(i === 0 && s.kind === "question"));

  const trailStart = afterQuestion.slice(0, count).map((s): TrailPreviewStep => {
    switch (s.kind) {
      case "source": {
        const r = byKey.get(s.resource);
        return { kind: s.kind, sourceType: r?.type, text: `${typeLabel(r?.type)} · ${r?.title ?? s.resource}` };
      }
      case "deadEnd": {
        const r = byKey.get(s.resource);
        return { kind: s.kind, sourceType: r?.type, text: `Dead end · ${r?.title ?? s.resource}` };
      }
      case "experiment":
        return { kind: s.kind, text: `Experiment · ${s.title}` };
      case "insight":
        return { kind: s.kind, text: `Insight · ${s.text}` };
      default:
        return { kind: s.kind, text: s.text };
    }
  });

  return {
    trailStart,
    moreSteps: Math.max(0, afterQuestion.length - trailStart.length),
    leadsTo: trail.steps.flatMap((s) => (s.kind === "openThread" ? [s.text] : [])),
  };
}

const TYPE_LABEL: Record<SourceType, string> = {
  video: "Video", article: "Article", book: "Book", paper: "Paper", podcast: "Podcast",
  conversation: "Conversation", tool: "Tool", course: "Course", datasheet: "Datasheet",
};

export function typeLabel(type: SourceType | undefined): string {
  return type ? TYPE_LABEL[type] : "Source";
}
