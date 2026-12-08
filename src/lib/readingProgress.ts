import "server-only";

import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { readingProgress } from "@/lib/db/schema";
import { expandIds, keysFor, matchKeys } from "@/lib/engagementAliases";

const COMPLETION_THRESHOLD = 0.8;
/** Below this, landing on a page doesn't count as "started reading". */
const CONTINUE_READING_MIN_PROGRESS = 0.05;

export type ReadingProgressRow = typeof readingProgress.$inferSelect;

export interface SaveReadingProgressInput {
  userId: string;
  contentId: string;
  contentType: string;
  seriesId?: string | null;
  scrollPercent: number;
  /** Force-complete regardless of scrollPercent, e.g. an explicit "Next episode" click. */
  completed?: boolean;
}

export async function saveReadingProgress({
  userId,
  contentId,
  contentType,
  seriesId,
  scrollPercent,
  completed,
}: SaveReadingProgressInput): Promise<void> {
  const clampedPercent = Math.min(1, Math.max(0, scrollPercent));
  const incomingCompleted = completed === true || clampedPercent >= COMPLETION_THRESHOLD;

  await db
    .insert(readingProgress)
    .values({
      userId,
      contentId,
      contentType,
      seriesId: seriesId ?? null,
      scrollPercent: clampedPercent,
      completed: incomingCompleted,
    })
    .onConflictDoUpdate({
      target: [readingProgress.userId, readingProgress.contentId, readingProgress.contentType],
      set: {
        scrollPercent: clampedPercent,
        seriesId: seriesId ?? null,
        lastReadAt: new Date(),
        // Sticky: once completed, stays completed even if this update's
        // percent/flag says otherwise (e.g. a later re-read from the top).
        completed: sql`${readingProgress.completed} OR ${incomingCompleted}`,
      },
    });
}

/** One item's saved progress, for scroll restoration. With old keys
 *  (engagementAliases), the furthest progress wins. */
export async function getReadingProgress(
  userId: string,
  contentId: string,
  contentType: string
): Promise<ReadingProgressRow | null> {
  const [row] = await db
    .select()
    .from(readingProgress)
    .where(and(eq(readingProgress.userId, userId), matchKeys(readingProgress, await keysFor(contentId, contentType))))
    .orderBy(desc(readingProgress.scrollPercent))
    .limit(1);
  return row ?? null;
}

/** Everything a reader has progress on, most recent first (the profile's Reading tab). */
export async function getUserReadingProgress(userId: string): Promise<ReadingProgressRow[]> {
  return db
    .select()
    .from(readingProgress)
    .where(and(eq(readingProgress.userId, userId), gt(readingProgress.scrollPercent, CONTINUE_READING_MIN_PROGRESS)))
    .orderBy(desc(readingProgress.lastReadAt));
}

/** Readers with any reading progress, per content id (for Most Popular). */
export async function getReaderCountsByContentIds(
  contentIds: string[],
  contentType: string
): Promise<Map<string, number>> {
  if (contentIds.length === 0) return new Map();
  const { keys, targetOf } = await expandIds(contentIds, contentType);
  const rows = await db
    .selectDistinct({ userId: readingProgress.userId, contentId: readingProgress.contentId, contentType: readingProgress.contentType })
    .from(readingProgress)
    .where(matchKeys(readingProgress, keys));
  const readers = new Map<string, Set<string>>();
  for (const r of rows) {
    const t = targetOf(r.contentId, r.contentType);
    if (t) readers.set(t, (readers.get(t) ?? new Set()).add(r.userId));
  }
  return new Map([...readers].map(([id, set]) => [id, set.size]));
}
