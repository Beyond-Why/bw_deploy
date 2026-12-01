// What the content loaders return. Frontmatter is documented in CLAUDE.md
// ("Content model") and enforced by scripts/validate-content.js.

import type { Highlight } from "@/lib/build";
import type { MotifName, Tone } from "@/lib/explore";
import type { ExperimentStep, Resource, Trail } from "@/lib/trail";

export interface Topic {
  slug: string;
  label: string;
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
  keywords: string[];
  /** From the story's word count. */
  minutes: number;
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
export type KitStatus = "none" | "planned" | "notify" | "on-sale";

export interface BuildMilestone {
  title: string;
  date: string;
  done: boolean;
  highlight: Highlight | null;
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
  kit: { status: KitStatus; url: string | null };
  parts: { name: string; qty: number; note: string | null; url: string | null }[];
  files: { label: string; href: string }[];
  draft: boolean;
}

export type Video =
  | { kind: "youtube"; id: string; short: boolean; url: string }
  | { kind: "file"; src: string };

export interface BuildLogMeta {
  id: string;
  build: string;
  /** NN from the file name logs/NN-<slug>.mdx. */
  n: number;
  /** The file name without .mdx ("02-first-signs-of-life"). */
  slug: string;
  title: string;
  date: string;
  expected: string;
  happened: string;
  broke: string | null;
  highlight: Highlight | null;
  video: Video | null;
  explorations: string[];
  draft: boolean;
}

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

export type ExperimentItem =
  | {
      source: "trail";
      key: string;
      date: string;
      exploration: { slug: string; title: string } & CardArt;
      step: ExperimentStep;
      /** The first media entry, resolved. */
      media: { kind: "youtube"; id: string; short: boolean; url: string } | { kind: "image" | "video"; src: string } | null;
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
