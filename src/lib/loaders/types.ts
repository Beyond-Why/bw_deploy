// What the content loaders return. Frontmatter is documented in CLAUDE.md
// ("Content model") and enforced by scripts/validate-content.js.

import type { MotifName, Tone } from "@/lib/explore";
import type { ExperimentStep, Resource, Trail } from "@/lib/trail";

export interface Topic {
  slug: string;
  label: string;
  /** The card's trail-taste heading ("What I chased"). */
  trailHeading: string;
}

/** Card art: the thumbnail if set, else motif + tone (from frontmatter, or
 *  picked from a hash of the slug when frontmatter has neither). */
export interface CardArt {
  thumbnail: string | null;
  thumbnailAlt: string | null;
  motif: MotifName;
  tone: Tone;
}

export interface ExplorationMeta extends CardArt {
  id: string;
  slug: string;
  /** The question. */
  title: string;
  /** A slug from src/content/topics.json. */
  topic: string;
  teaser: string;
  published: string;
  updated: string | null;
  description: string | null;
  draft: boolean;
  /** Old paths that redirect here; anchors allowed ("/deep-dives/x/ep-2#part-2"). */
  redirectFrom: string[];
  seoTitle: string | null;
  /** Overrides the topic's trailHeading on the card. */
  trailHeading: string | null;
  keywords: string[];
  /** From the story's word count. */
  minutes: number;
  /** The hover card's colour for a thumbnail card: frontmatter `tint`, else
   *  the thumbnail's dominant colour, darkened. null on motif-art cards. */
  tint: string | null;
  /** The exploration page's hero image; the thumbnail when not set. */
  hero: string | null;
  heroAlt: string | null;
  /** CSS object-position for the band's crop, e.g. "50% 30%". */
  heroFocus: string | null;
}

export interface ExplorationEntry {
  meta: ExplorationMeta;
  /** null until the exploration has a trail.json (story-only for now). */
  trail: Trail | null;
}

export interface Exploration extends ExplorationEntry {
  /** The MDX body of index.mdx. */
  source: string;
}

export type BuildStatus = "active" | "paused" | "shipped" | "planned";

export interface BuildMilestone {
  title: string;
  date: string;
  done: boolean;
}

export interface BuildMeta extends CardArt {
  id: string;
  slug: string;
  number: number;
  title: string;
  topic: string;
  status: BuildStatus;
  description: string;
  started: string;
  /** Sorted by date. */
  milestones: BuildMilestone[];
  /** Exploration slugs. */
  explorations: string[];
  parts: { name: string; qty: number; note: string | null; url: string | null }[];
  files: { label: string; href: string }[];
  /** `color:` resolved: the banner's base and glow; null when unset. */
  color: BuildColor | null;
  draft: boolean;
}

export interface BuildColor {
  base: string;
  glow: string;
}

/** `seconds` is the optional duration from frontmatter, for the chip. */
export type Video = (
  | { kind: "youtube"; id: string; short: boolean; url: string }
  | { kind: "file"; src: string }
) & { seconds: number | null };

export interface BuildLogMeta {
  id: string;
  build: string;
  /** NN from the file name logs/NN-<slug>.mdx. */
  n: number;
  /** The file name without .mdx ("02-first-signs-of-life"). */
  slug: string;
  title: string;
  date: string;
  expected: string | null;
  happened: string | null;
  broke: string | null;
  video: Video | null;
  explorations: string[];
  /** In frontmatter order; `src` is a public URL. */
  photos: BuildPhoto[];
  refs: BuildRefInput[];
  /** The first sentence of the log's text (the banner caption). */
  excerpt: string;
  draft: boolean;
}

export interface BuildPhoto {
  src: string;
  alt: string;
}

/** A log's `refs:` entry. A string is an exploration slug or a resource key
 *  from a trail; an object declares a resource that no trail has. */
export type BuildRefInput =
  | { kind: "exploration"; slug: string }
  | { kind: "key"; key: string }
  | { kind: "inline"; key: string; title: string; type: string | null; url: string | null };

export interface BuildEntry {
  meta: BuildMeta;
  /** Newest first. */
  logs: BuildLogMeta[];
}

export interface Build {
  meta: BuildMeta;
  source: string;
  /** Newest first. */
  logs: { meta: BuildLogMeta; source: string }[];
}

export interface QuestionLink {
  type: "exploration" | "build" | "step";
  slug: string;
  /** Required when type is "step". */
  step: number | null;
}

export interface QuickQuestion {
  id: string;
  slug: string;
  question: string;
  hook: string;
  links: QuestionLink[];
  published: string;
  draft: boolean;
}

export interface ResourceEntry extends Resource {
  /** URL id for /resources/<id> (rule in CLAUDE.md). */
  id: string;
  /** Every trail that uses it, with the steps (sources and dead ends). */
  usages: { slug: string; title: string; steps: number[] }[];
}

export type ClipItem =
  | {
      source: "trail";
      key: string;
      date: string;
      exploration: { slug: string; title: string } & CardArt;
      step: ExperimentStep;
      /** The first media entry, resolved. */
      media: { kind: "youtube"; id: string; short: boolean; url: string } | { kind: "image" | "video"; src: string } | null;
      /** step.duration: seconds of the first media, if it's a video. */
      seconds: number | null;
    }
  | {
      source: "log";
      key: string;
      date: string;
      build: { slug: string; title: string; number: number } & CardArt;
      log: BuildLogMeta;
      video: Video;
    };

export interface OpenThreadItem {
  /** "<exploration slug>#step-<n>": the stable key for votes. */
  key: string;
  n: number;
  text: string;
  /** Slug of the exploration it became, if any. */
  next: string | null;
  exploration: { slug: string; title: string };
}
