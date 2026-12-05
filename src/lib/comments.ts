import "server-only";

import { and, asc, count, countDistinct, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { comments } from "@/lib/db/schema";
import { getCommentLikeData } from "@/lib/commentLikes";
import { keysFor, matchKeys } from "@/lib/engagementAliases";

export type CommentRow = typeof comments.$inferSelect;

export interface CommentData {
  id: string;
  userId: string;
  userHandle: string;
  userDisplayName: string;
  userAvatarUrl: string | null;
  contentId: string;
  contentType: string;
  seriesId: string;
  episodeNumber: string | null;
  episodeTitle: string | null;
  parentId: string | null;
  body: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  likeCount: number;
  likedByMe: boolean;
}

export interface CommentWithReplies extends CommentData {
  replies: CommentData[];
}

export type CommentSort = "newest" | "top";

export interface CreateCommentParams {
  userId: string;
  userHandle: string;
  userDisplayName: string;
  userAvatarUrl: string | null;
  contentId: string;
  contentType: string;
  seriesId: string;
  episodeNumber?: string | null;
  episodeTitle?: string | null;
  parentId?: string | null;
  body: string;
}

/** Soft-deleted comments keep their row (thread structure + reply counts
 *  stay accurate) but redact everything the author wrote/was. */
function serializeComment(
  row: CommentRow,
  likeCount: number,
  likedByMe: boolean
): CommentData {
  return {
    id: row.id,
    userId: row.userId,
    userHandle: row.userHandle,
    userDisplayName: row.isDeleted ? "Deleted" : row.userDisplayName,
    userAvatarUrl: row.isDeleted ? null : row.userAvatarUrl,
    contentId: row.contentId,
    contentType: row.contentType,
    seriesId: row.seriesId,
    episodeNumber: row.episodeNumber,
    episodeTitle: row.episodeTitle,
    parentId: row.parentId,
    body: row.isDeleted ? "[deleted]" : row.body,
    isDeleted: row.isDeleted,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    likeCount,
    likedByMe,
  };
}

/** Builds top-level comments (with nested replies) from a flat row set —
 *  one query, no N+1, since a single episode/series thread is never large
 *  enough to need pagination or SQL-side aggregation. Like counts are
 *  fetched in one batched follow-up query for every comment id involved. */
async function buildThreads(
  rows: CommentRow[],
  sort: CommentSort,
  viewerUserId: string | null
): Promise<CommentWithReplies[]> {
  const topLevel: CommentRow[] = [];
  const repliesByParent = new Map<string, CommentRow[]>();

  for (const row of rows) {
    if (row.parentId) {
      const list = repliesByParent.get(row.parentId);
      if (list) list.push(row);
      else repliesByParent.set(row.parentId, [row]);
    } else {
      topLevel.push(row);
    }
  }

  for (const list of repliesByParent.values()) {
    list.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  const sortedTop = [...topLevel].sort((a, b) => {
    if (sort === "top") {
      const replyDiff =
        (repliesByParent.get(b.id)?.length ?? 0) - (repliesByParent.get(a.id)?.length ?? 0);
      if (replyDiff !== 0) return replyDiff;
    }
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  const { counts, likedByViewer } = await getCommentLikeData(
    rows.map((r) => r.id),
    viewerUserId
  );
  const toData = (row: CommentRow) =>
    serializeComment(row, counts.get(row.id) ?? 0, likedByViewer.has(row.id));

  return sortedTop.map((row) => ({
    ...toData(row),
    replies: (repliesByParent.get(row.id) ?? []).map(toData),
  }));
}

/** Comments (soft-deleted excluded) and the number of people who wrote them, for one item. */
export async function getCommentStats(contentId: string, contentType: string): Promise<{ comments: number; people: number }> {
  const [row] = await db
    .select({ comments: count(), people: countDistinct(comments.userId) })
    .from(comments)
    .where(and(matchKeys(comments, await keysFor(contentId, contentType)), eq(comments.isDeleted, false)));
  return { comments: row?.comments ?? 0, people: row?.people ?? 0 };
}

/** Episode/hub thread — every comment (top-level + replies) for one contentId. */
export async function getCommentsForContent(
  contentId: string,
  sort: CommentSort,
  viewerUserId: string | null
): Promise<CommentWithReplies[]> {
  // An exploration's thread includes comments filed under its old keys
  // (engagementAliases); they keep their episode number for the tag.
  const keys = await keysFor(contentId, "exploration");
  const rows = await db
    .select()
    .from(comments)
    .where(keys.length > 1 ? matchKeys(comments, keys) : eq(comments.contentId, contentId));
  return buildThreads(rows, sort, viewerUserId);
}

export async function createComment(params: CreateCommentParams): Promise<CommentData> {
  const [row] = await db
    .insert(comments)
    .values({
      userId: params.userId,
      userHandle: params.userHandle,
      userDisplayName: params.userDisplayName,
      userAvatarUrl: params.userAvatarUrl,
      contentId: params.contentId,
      contentType: params.contentType,
      seriesId: params.seriesId,
      episodeNumber: params.episodeNumber ?? null,
      episodeTitle: params.episodeTitle ?? null,
      parentId: params.parentId ?? null,
      body: params.body,
    })
    .returning();
  return serializeComment(row, 0, false);
}

/** Soft delete only, owner-gated. Returns false if the comment doesn't
 *  exist or isn't owned by this user (nothing to distinguish the two —
 *  the caller treats both as a 404). */
export async function softDeleteComment(id: string, userId: string): Promise<boolean> {
  const [row] = await db
    .update(comments)
    .set({ isDeleted: true, updatedAt: new Date() })
    .where(and(eq(comments.id, id), eq(comments.userId, userId)))
    .returning({ id: comments.id });
  return !!row;
}

/** Soft-deletes a top-level comment AND every reply to it, atomically, in
 *  one DB transaction — distinct from softDeleteComment's single-row
 *  delete, used only for the "delete this comment and its replies"
 *  confirmation flow (a parent whose replies include ones from other
 *  people). Ownership is checked only against the parent — the caller
 *  must own `parentId` and it must actually be a top-level comment
 *  (parentId IS NULL); the replies being removed can belong to anyone,
 *  since deleting the parent intentionally takes the whole thread with
 *  it. If the ownership/shape check fails, the first update matches zero
 *  rows and nothing else runs — no partial state, nothing to roll back.
 *  If the reply update throws, the transaction rolls back automatically,
 *  including the parent's own flip — never a partially-deleted thread. */
export async function softDeleteThread(parentId: string, userId: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [parent] = await tx
      .update(comments)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(and(eq(comments.id, parentId), eq(comments.userId, userId), isNull(comments.parentId)))
      .returning({ id: comments.id });

    if (!parent) return false;

    await tx
      .update(comments)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(comments.parentId, parentId));

    return true;
  });
}

/** A single comment's direct replies, from any author — soft-deleted ones
 *  included and redacted, same convention as the main discussion thread —
 *  oldest first. Used to expand one of the profile owner's top-level
 *  comments without re-fetching the whole page/thread it lives on. */
export async function getRepliesForComment(
  parentId: string,
  viewerUserId: string | null = null
): Promise<CommentData[]> {
  const rows = await db
    .select()
    .from(comments)
    .where(eq(comments.parentId, parentId))
    .orderBy(asc(comments.createdAt));
  const { counts, likedByViewer } = await getCommentLikeData(rows.map((r) => r.id), viewerUserId);
  return rows.map((row) => serializeComment(row, counts.get(row.id) ?? 0, likedByViewer.has(row.id)));
}
