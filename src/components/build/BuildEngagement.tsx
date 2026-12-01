"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CommentSection } from "@/components/comments/CommentSection";
import type { StoryEngagement } from "@/components/explore/story/StoryReader";
import { ActionBar } from "@/components/reading/EpisodeReader";
import { useReadingProgress } from "@/hooks/useReadingProgress";

function useScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    let ticking = false;
    const compute = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(compute);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    compute();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return p;
}

/** Like, discuss, save and share for a build; also records reading progress. */
export function BuildActions({ engagement, title }: { engagement: StoryEngagement; title: string }) {
  const scrollPercent = useScrollProgress();
  useReadingProgress({
    contentId: engagement.contentId,
    contentType: engagement.contentType,
    seriesId: engagement.seriesId,
    scrollProgress: scrollPercent,
    isAuthenticated: engagement.isAuthenticated,
  });
  return (
    <ActionBar
      contentId={engagement.contentId}
      contentType={engagement.contentType}
      title={title}
      initialLikeCount={engagement.initialLikeCount}
      initialLiked={engagement.initialLiked}
      initialBookmarkCount={engagement.initialBookmarkCount}
      initialBookmarked={engagement.initialBookmarked}
      bookmarkMetadata={engagement.bookmarkMetadata}
      isAuthenticated={engagement.isAuthenticated}
      scrollPercent={scrollPercent}
      onCommentClick={() => document.getElementById("discussion")?.scrollIntoView({ behavior: "smooth" })}
    />
  );
}

export function BuildDiscussion({ engagement }: { engagement: StoryEngagement }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <CommentSection
      contentId={engagement.contentId}
      seriesId={engagement.seriesId}
      contentType={engagement.contentType}
      user={engagement.user}
      onRequestAuth={() => router.push(`/signin?next=${encodeURIComponent(pathname)}`)}
    />
  );
}
