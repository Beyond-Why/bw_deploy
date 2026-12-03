"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CommentSection } from "@/components/comments/CommentSection";
import type { StoryEngagement } from "@/components/explore/story/StoryReader";
import { ActionBar } from "@/components/reading/EpisodeReader";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { Icon } from "@/components/icons/Icon";
import styles from "./BuildEngagement.module.css";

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

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Like, "N comments", save and share for a build; also records reading progress. */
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
      commentLabel={plural(engagement.commentCount, "comment")}
      // Step 3 opens the side panel here; until then it goes to the box after the log.
      onCommentClick={() => document.getElementById("discussion")?.scrollIntoView({ behavior: "smooth", block: "center" })}
    />
  );
}

/** After the log: "N people are talking about this build" and Open
 *  discussion. Until the side panel (step 3) the comments open in place. */
export function BuildDiscussion({ engagement }: { engagement: StoryEngagement }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const n = engagement.commenters;
  return (
    <>
      <div className={styles.box}>
        <div className={styles.text}>
          <span className={styles.head}>
            {n === 0 ? "Nobody has said anything yet" : `${n} ${n === 1 ? "person is" : "people are"} talking about this build`}
          </span>
          <span className={styles.sub}>Ask a question or tell me what you&apos;d do differently.</span>
        </div>
        <button type="button" className={styles.open} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <Icon name="act-discuss" size={18} />
          {open ? "Hide discussion" : "Open discussion"}
        </button>
      </div>
      {open && (
        <div className={styles.thread}>
          <CommentSection
            contentId={engagement.contentId}
            seriesId={engagement.seriesId}
            contentType={engagement.contentType}
            user={engagement.user}
            onRequestAuth={() => router.push(`/signin?next=${encodeURIComponent(pathname)}`)}
          />
        </div>
      )}
    </>
  );
}
