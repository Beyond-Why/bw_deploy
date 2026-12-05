import "server-only";

import { and, eq, or, type SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { getExplorations } from "@/lib/loaders";

/**
 * Old engagement that counts toward a v2 exploration, at read time only:
 * no data is rewritten. The Deep Dive "The Field That Powers the World"
 * (its hub and 4 episodes) became one exploration. New writes use only
 * the exploration's own key (content_type "exploration", its UUID).
 */
export interface ContentKey {
  contentType: string;
  contentId: string;
}

const FIELD = "the-field-that-powers-the-world";
const FIELD_DD = `deep-dives/${FIELD}`;

/** New exploration slug → the old keys whose rows count toward it. */
const ALIASES: Record<string, ContentKey[]> = {
  [FIELD]: [
    // The hub's own discussion thread (CommentSection posted it under deep-dives/<series>).
    { contentType: "series", contentId: FIELD_DD },
    ...[1, 2, 3, 4].map((n) => ({ contentType: "episode", contentId: `${FIELD_DD}/episode_${n}` })),
  ],
};

/** Every old key the alias map knows, with the slug it counts toward. */
export function allAliasKeys(): (ContentKey & { slug: string })[] {
  return Object.entries(ALIASES).flatMap(([slug, keys]) => keys.map((k) => ({ ...k, slug })));
}

/** UUID → slug for explorations that have aliases (from the loaders). */
async function aliasedIds(): Promise<Map<string, string>> {
  const explorations = await getExplorations();
  return new Map(explorations.filter((e) => ALIASES[e.meta.slug]).map((e) => [e.meta.id, e.meta.slug]));
}

/** The key itself plus any old keys that count toward it. */
export async function keysFor(contentId: string, contentType: string): Promise<ContentKey[]> {
  const self = { contentId, contentType };
  if (contentType !== "exploration") return [self];
  const slug = (await aliasedIds()).get(contentId);
  return slug ? [self, ...ALIASES[slug]] : [self];
}

/** For batch counts: each requested id with its old keys, and a way back. */
export async function expandIds(contentIds: string[], contentType: string) {
  const keys = (await Promise.all(contentIds.map((id) => keysFor(id, contentType)))).flatMap((ks, i) =>
    ks.map((k) => ({ ...k, target: contentIds[i] })),
  );
  return {
    keys,
    targetOf: (contentId: string, type: string) => keys.find((k) => k.contentId === contentId && k.contentType === type)?.target,
  };
}

/** WHERE (content_id, content_type) is any of these keys. */
export function matchKeys(table: { contentId: PgColumn; contentType: PgColumn }, keys: ContentKey[]): SQL {
  const each = keys.map((k) => and(eq(table.contentId, k.contentId), eq(table.contentType, k.contentType))!);
  return each.length === 1 ? each[0] : or(...each)!;
}
