import "server-only";
import { getLikeCountsByContentIds } from "@/lib/likes";
import { getReaderCountsByContentIds } from "@/lib/readingProgress";

/** Likes plus readers with progress, per exploration UUID. null when the
 *  database can't be reached (the caller falls back to curation). */
export async function explorationEngagement(ids: string[]): Promise<Map<string, number> | null> {
  try {
    const [likes, readers] = await Promise.all([
      getLikeCountsByContentIds(ids, "exploration"),
      getReaderCountsByContentIds(ids, "exploration"),
    ]);
    return new Map(ids.map((id) => [id, (likes.get(id) ?? 0) + (readers.get(id) ?? 0)]));
  } catch (err) {
    console.warn("Most Popular: engagement unavailable, using curation:", err instanceof Error ? err.message : err);
    return null;
  }
}
