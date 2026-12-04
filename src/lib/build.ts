// Plain data the build UI components take. Built from
// src/content/builds/<slug>/ by the loaders (src/lib/loaders/adapters.ts).

import type { SeriesStatus } from "@/components/library/StatusPill";
import type { MotifName, Tone, TrailSummary } from "./explore";

export interface Milestone {
  title: string;
  /** YYYY-MM-DD: when it happened, or the target date. */
  date: string;
  done: boolean;
  href?: string;
}

/** One dated log, `logs/NN-<slug>.mdx`. */
export interface BuildLog {
  n: number;
  slug: string;
  title: string;
  date: string;
  expected?: string;
  happened?: string;
  broke?: string;
  /** The log's first photo (the banner uses it). */
  photo?: { src: string; alt: string };
  /** The first sentence of the log (the banner caption). */
  excerpt?: string;
  /** A short line under "What happened", e.g. "That's the next log." */
  note?: string;
  href?: string;
}

export interface BuildData {
  number: number;
  slug: string;
  title: string;
  topic: string;
  /** Same vocabulary as StatusPill: "in-progress" shows as "Active build". */
  status: SeriesStatus;
  description: string;
  /** Sorted by date; future ones only feed the countdown. */
  milestones: Milestone[];
  /** Newest first. */
  logs: BuildLog[];
  explorations: { slug: string; title: string; summary?: TrailSummary | null }[];
  /** Card art: the thumbnail, else motif art on its tone. */
  thumbnail?: string | null;
  thumbnailAlt?: string | null;
  motif?: MotifName;
  tone?: Tone;
  /** `color:` from frontmatter: the banner glow, the hero fade and the
   *  page wash. Unset keeps the default look. */
  color?: { base: string; glow: string } | null;
  /** Shown with a DRAFT pill (dev and previews only). */
  draft?: boolean;
}

/** Zero-padded build number: 1 → "01". */
export function buildNumber(n: number): string {
  return String(n).padStart(2, "0");
}

/** The first milestone that hasn't happened yet. */
export function nextMilestone(milestones: Milestone[]): Milestone | undefined {
  return milestones.find((m) => !m.done);
}
