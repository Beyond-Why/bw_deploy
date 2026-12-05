import "server-only";

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { likes } from "@/lib/db/schema";
import { expandIds, keysFor, matchKeys } from "@/lib/engagementAliases";

const people = sql<number>`count(distinct ${likes.userId})`.mapWith(Number);

export interface LikeState {
  count: number;
  liked: boolean;
}

/** Batch like counts for a set of content ids of one type — one grouped
 *  query, not one per id (used by the hub page's episode-row engagement
 *  counts, which would otherwise be an N+1 across every episode). */
export async function getLikeCountsByContentIds(
  contentIds: string[],
  contentType: string
): Promise<Map<string, number>> {
  if (contentIds.length === 0) return new Map();
  // Old keys (engagementAliases) count too: one like per reader per item.
  const { keys, targetOf } = await expandIds(contentIds, contentType);
  const rows = await db
    .selectDistinct({ userId: likes.userId, contentId: likes.contentId, contentType: likes.contentType })
    .from(likes)
    .where(matchKeys(likes, keys));
  const readers = new Map<string, Set<string>>();
  for (const r of rows) {
    const t = targetOf(r.contentId, r.contentType);
    if (t) readers.set(t, (readers.get(t) ?? new Set()).add(r.userId));
  }
  return new Map([...readers].map(([id, set]) => [id, set.size]));
}

export async function getLikeCount(contentId: string, contentType: string): Promise<number> {
  const [row] = await db
    .select({ value: people })
    .from(likes)
    .where(matchKeys(likes, await keysFor(contentId, contentType)));
  return row?.value ?? 0;
}

async function isLikedByUser(
  userId: string,
  contentId: string,
  contentType: string
): Promise<boolean> {
  const [row] = await db
    .select({ id: likes.id })
    .from(likes)
    .where(and(eq(likes.userId, userId), matchKeys(likes, await keysFor(contentId, contentType))))
    .limit(1);
  return !!row;
}

/** Combined read used by both the API route (GET) and server-rendered pages. */
export async function getLikeState(
  userId: string | null,
  contentId: string,
  contentType: string
): Promise<LikeState> {
  const [likeCount, liked] = await Promise.all([
    getLikeCount(contentId, contentType),
    userId ? isLikedByUser(userId, contentId, contentType) : Promise.resolve(false),
  ]);
  return { count: likeCount, liked };
}

/** Toggles the current user's like and returns the resulting state. */
export async function toggleLike(
  userId: string,
  contentId: string,
  contentType: string
): Promise<LikeState> {
  const alreadyLiked = await isLikedByUser(userId, contentId, contentType);

  if (alreadyLiked) {
    // The reader's own unlike also clears their like from an old key, or
    // it would still count. New likes go only to the new key.
    await db
      .delete(likes)
      .where(and(eq(likes.userId, userId), matchKeys(likes, await keysFor(contentId, contentType))));
  } else {
    await db
      .insert(likes)
      .values({ userId, contentId, contentType })
      .onConflictDoNothing();
  }

  const likeCount = await getLikeCount(contentId, contentType);
  return { count: likeCount, liked: !alreadyLiked };
}
