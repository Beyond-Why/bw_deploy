import type { CurrentUser } from "@/components/comments/CommentSection";
import type { StoryEngagement } from "@/components/explore/story/StoryReader";
import { getCurrentUser } from "@/lib/auth/getUser";
import { getBookmarkState } from "@/lib/bookmarks";
import { getCommentStats } from "@/lib/comments";
import { getLikeState } from "@/lib/likes";
import { getProfileById } from "@/lib/profile";
import { getReadingProgress } from "@/lib/readingProgress";

interface EngagementInput {
  /** The content's permanent UUID (frontmatter id). */
  contentId: string;
  contentType: "exploration" | "build";
  slug: string;
  title: string;
  url: string;
  thumbnail: string | null;
  topic: string;
  resume: boolean;
}

/** Likes, bookmarks, reading progress and the comment author for one
 *  exploration or build. Keyed by UUID + content type; series_id gets the
 *  slug. If the database is unreachable the page still renders, with
 *  zero counts. */
export async function getEngagement(input: EngagementInput): Promise<StoryEngagement> {
  const base: StoryEngagement = {
    contentId: input.contentId,
    contentType: input.contentType,
    seriesId: input.slug,
    initialLikeCount: 0,
    initialLiked: false,
    initialBookmarkCount: 0,
    initialBookmarked: false,
    bookmarkMetadata: {
      contentTitle: input.title,
      contentUrl: input.url,
      seriesTitle: null,
      seriesSlug: input.slug,
      episodeNumber: null,
      thumbnailUrl: input.thumbnail,
      contentCategory: input.topic,
    },
    isAuthenticated: false,
    user: null,
    resumeScrollPercent: null,
    commentCount: 0,
    commenters: 0,
  };

  try {
    const user = await getCurrentUser();
    const profile = user ? await getProfileById(user.id) : null;
    const currentUser: CurrentUser | null = profile
      ? {
          id: profile.id,
          handle: profile.username,
          displayName: profile.displayName || profile.username,
          avatarUrl: profile.avatarUrl,
        }
      : null;
    const [like, bookmark, progress, talk] = await Promise.all([
      getLikeState(user?.id ?? null, input.contentId, input.contentType),
      getBookmarkState(user?.id ?? null, input.contentId, input.contentType),
      input.resume && user ? getReadingProgress(user.id, input.contentId, input.contentType) : Promise.resolve(null),
      getCommentStats(input.contentId, input.contentType),
    ]);
    return {
      ...base,
      initialLikeCount: like.count,
      initialLiked: like.liked,
      initialBookmarkCount: bookmark.count,
      initialBookmarked: bookmark.bookmarked,
      isAuthenticated: !!user,
      user: currentUser,
      resumeScrollPercent: progress ? progress.scrollPercent : null,
      commentCount: talk.comments,
      commenters: talk.people,
    };
  } catch (err) {
    console.warn(`Engagement for ${input.contentType} ${input.slug} unavailable; rendering without counts:`, err instanceof Error ? err.message : err);
    return base;
  }
}
