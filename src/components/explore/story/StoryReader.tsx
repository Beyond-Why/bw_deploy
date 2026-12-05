"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { CurrentUser } from "@/components/comments/CommentSection";
import { Icon } from "@/components/icons/Icon";
import { ActionBar } from "@/components/reading/EpisodeReader";
import readerStyles from "@/components/reading/EpisodeReader.module.css";
import type { BookmarkMetadata } from "@/hooks/useBookmark";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { openSidePanel, SidePanel } from "@/components/panel/SidePanel";
import { DraftPill } from "@/components/ui/DraftPill";
import { loadTrailCanvas, openTrail, TrailOverlay, type TrailOverlayProps } from "@/components/trail/TrailOverlay";
import { formatLongDate } from "@/lib/dates";
import styles from "./StoryReader.module.css";

export interface StoryEngagement {
  /** The content's permanent UUID. */
  contentId: string;
  contentType: "exploration" | "build";
  /** Fills comments.series_id / reading_progress.series_id (no migration in December). */
  seriesId: string;
  initialLikeCount: number;
  initialLiked: boolean;
  initialBookmarkCount: number;
  initialBookmarked: boolean;
  bookmarkMetadata: BookmarkMetadata;
  isAuthenticated: boolean;
  user: CurrentUser | null;
  resumeScrollPercent: number | null;
  /** Comments and the people who wrote them (0 when the database is down). */
  commentCount: number;
  commenters: number;
}

interface StoryReaderProps {
  title: string;
  /** The topic label, shown as the grey kicker. */
  topic: string;
  teaser: string;
  /** Shows a DRAFT pill beside the kicker (dev and previews only). */
  draft?: boolean;
  published: string;
  minutes: number;
  /** The full-width band at the top: the hero image, else the thumbnail,
   *  else the motif art. */
  hero: ReactNode;
  /** The research trail canvas (null: story only, no trail yet). */
  trail: TrailOverlayProps | null;
  /** The side panel's Explore tab. */
  sidebar: ReactNode;
  /** Items in the Explore tab (the side panel opens on Discussion under 2). */
  exploreItems?: number;
  engagement: StoryEngagement;
  /** After the story: the discussion box and "Keep exploring". */
  end?: ReactNode;
  children: ReactNode;
}

/** The exploration page: one centred reading column (kicker, title, subtitle,
 *  author line, action bar, hero, story), and the side panel's edge tab. */
export function StoryReader({
  title,
  topic,
  teaser,
  draft = false,
  published,
  minutes,
  hero,
  trail,
  sidebar,
  exploreItems,
  engagement,
  end,
  children,
}: StoryReaderProps) {
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    let ticking = false;
    const compute = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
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

  // The story streams in after the loading shell, so the browser's own jump
  // to #episode-N happens before the anchor exists. With a trail, #trail and
  // #trail-step-N open the canvas instead (TrailOverlay).
  const hasTrail = trail !== null;
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id || id === "trail" || (hasTrail && /^trail-step-\d+$/.test(id))) return;
    document.getElementById(id)?.scrollIntoView();
  }, [hasTrail]);

  useReadingProgress({
    contentId: engagement.contentId,
    contentType: engagement.contentType,
    seriesId: engagement.seriesId,
    scrollProgress,
    isAuthenticated: engagement.isAuthenticated,
  });

  useEffect(() => {
    const resume = engagement.resumeScrollPercent;
    if (resume == null) return;
    const t = setTimeout(() => {
      const max = document.body.scrollHeight - window.innerHeight;
      if (max > 0) window.scrollTo({ top: resume * max, behavior: "smooth" });
    }, 100);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onComment = useCallback(() => openSidePanel("discussion"), []);

  return (
    <>
      <div className={styles.band} data-story-band>
        {hero}
      </div>
      <article className={styles.column} data-story-column>
        <header className={styles.header}>
          <span className={styles.kicker}>
            {topic}
            {draft && <DraftPill className={styles.draftPill} />}
          </span>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subtitle}>{teaser}</p>
          <div className={styles.author}>
            <span className={styles.avatar} aria-hidden="true">
              M
            </span>
            <span className={styles.byline}>
              <b>Madhav</b>
              <span>
                <time dateTime={published}>{formatLongDate(published)}</time> · {minutes} min read
              </span>
            </span>
          </div>
          <div className={styles.bar}>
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
              scrollPercent={scrollProgress}
              onCommentClick={onComment}
              commentLabel={String(engagement.commentCount)}
              trailing={
                trail ? (
                  <button
                    type="button"
                    className={styles.trailButton}
                    data-trail-button
                    aria-haspopup="dialog"
                    onClick={() => openTrail()}
                    onPointerEnter={() => void loadTrailCanvas()}
                    onFocus={() => void loadTrailCanvas()}
                  >
                    <Icon name="act-trail" size={16} />
                    Research trail
                  </button>
                ) : null
              }
            />
          </div>
        </header>
        <div className={`${readerStyles.prose} ${styles.story}`}>{children}</div>
        {end && <div className={styles.end}>{end}</div>}
      </article>
      <SidePanel engagement={engagement} explore={sidebar} exploreItems={exploreItems} />
      {trail && <TrailOverlay {...trail} />}
    </>
  );
}
