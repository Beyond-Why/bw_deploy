import path from "path";
import { cache } from "react";
import { CONTENT_DIR, readText } from "./read";
import type { Topic } from "./types";

export const getTopics = cache(async (): Promise<Topic[]> => {
  const raw = await readText(path.join(CONTENT_DIR, "topics.json"));
  return raw ? (JSON.parse(raw) as Topic[]) : [];
});

export function topicLabel(topics: Topic[], slug: string): string {
  return topics.find((t) => t.slug === slug)?.label ?? slug;
}

export function topicTrailHeading(topics: Topic[], slug: string): string {
  return topics.find((t) => t.slug === slug)?.trailHeading ?? "The trail";
}
