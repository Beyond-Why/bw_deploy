import path from "path";
import { cache } from "react";
import { CONTENT_DIR, readMatter, strings } from "./read";

export interface Curation {
  /** Exploration slug for the hero. */
  hero: string | null;
  /** Most Popular's fallback list of exploration slugs. */
  mostPopular: string[];
  /** The hand-picked "Robots, and the ideas behind them" row. */
  robots: string[];
}

/** src/content/curation/homepage.mdx */
export const getCuration = cache(async (): Promise<Curation> => {
  const parsed = await readMatter(path.join(CONTENT_DIR, "curation", "homepage.mdx"));
  const data = parsed?.data ?? {};
  return {
    hero: typeof data.hero === "string" ? data.hero : null,
    mostPopular: strings(data.mostPopular),
    robots: strings(data.robots),
  };
});
