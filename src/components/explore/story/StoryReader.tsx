"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CommentSection, type CurrentUser } from "@/components/comments/CommentSection";
import { ActionBar } from "@/components/reading/EpisodeReader";
import readerStyles from "@/components/reading/EpisodeReader.module.css";
import { TableOfContents } from "@/components/reading/TableOfContents";
import type { BookmarkMetadata } from "@/hooks/useBookmark";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { openSidePanel, SidePanel } from "@/components/panel/SidePanel";
import { DraftPill } from "@/components/ui/DraftPill";
import { formatLongDate } from "@/lib/dates";
import styles from "./StoryReader.module.css";

const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");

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
  /** "Physics · 18 min" */
  kicker: string;
  /** Shows a DRAFT pill beside the kicker (dev and previews only). */
  draft?: boolean;
  published: string;
  thumbnail: string | null;
  thumbnailAlt: string | null;
  /** Cover art when there's no thumbnail. */
  cover?: ReactNode;
  /** Trail counts, the Story / Trail toggle. */
  meta?: ReactNode;
  /** The trail rail (wide screens, Focus mode). */
  rail?: ReactNode;
  /** After the body: "Where this leads". */
  after?: ReactNode;
  /** The Explore tab: in the side panel, and in Full mode's sidebar. */
  sidebar: ReactNode;
  /** Items in the Explore tab (the side panel opens on Discussion under 2). */
  exploreItems?: number;
  engagement: StoryEngagement;
  /** Story view shows the table of contents; the trail view doesn't. */
  showToc?: boolean;
  children: ReactNode;
}

/** The exploration reader: the Deep Dive reader's Focus / Explore modes,
 *  parallax cover and action bar, without episodes. */
export function StoryReader({
  title,
  kicker,
  draft = false,
  published,
  thumbnail,
  thumbnailAlt,
  cover,
  meta,
  rail,
  after,
  sidebar,
  exploreItems,
  engagement,
  showToc = true,
  children,
}: StoryReaderProps) {
  const [mode, setMode] = useState<"focus" | "explore">("focus");
  const [paneVisible, setPaneVisible] = useState(true);
  const [tab, setTab] = useState<"explore" | "comments">("explore");
  const [scrollProgress, setScrollProgress] = useState(0);
  const switching = useRef(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const sideRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  const switchMode = useCallback((next: "focus" | "explore") => {
    if (switching.current) return;
    if (next === "explore" && window.innerWidth < 768) return;
    switching.current = true;
    setPaneVisible(false);
    setTimeout(() => {
      setMode(next);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setPaneVisible(true);
          switching.current = false;
        }),
      );
    }, 150);
  }, []);

  // The navbar's Focus / Explore pill talks to the reader through these events.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("episode-reader-mounted"));
    return () => {
      window.dispatchEvent(new CustomEvent("episode-reader-unmounted"));
    };
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("explore-mode-change", { detail: { explore: mode === "explore" } }));
    const onToggle = () => {
      if (mode === "explore") switchMode("focus");
      else {
        setTab("explore");
        switchMode("explore");
      }
    };
    const onResize = () => {
      if (window.innerWidth < 768 && mode === "explore") {
        setMode("focus");
        setPaneVisible(true);
      }
    };
    window.addEventListener("explore-toggle", onToggle);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("explore-toggle", onToggle);
      window.removeEventListener("resize", onResize);
    };
  }, [mode, switchMode]);

  // Focus scrolls the window; Explore scrolls the article frame.
  useEffect(() => {
    let ticking = false;
    const compute = () => {
      const el = frameRef.current;
      let ratio: number;
      if (mode === "explore" && el) {
        const max = el.scrollHeight - el.clientHeight;
        ratio = max > 0 ? el.scrollTop / max : 0;
      } else {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        ratio = max > 0 ? window.scrollY / max : 0;
      }
      setScrollProgress(Math.min(1, Math.max(0, ratio)));
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(compute);
      }
    };
    const target: Window | HTMLDivElement = mode === "explore" && frameRef.current ? frameRef.current : window;
    target.addEventListener("scroll", onScroll, { passive: true });
    compute();
    return () => target.removeEventListener("scroll", onScroll);
  }, [mode]);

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

  const article = (
    <article className={cx(readerStyles.article, styles.storyArticle)}>
      <header id="episode-top" className={readerStyles.header}>
        {thumbnail ? (
          <div className={readerStyles.imageLayer}>
            <Image
              src={thumbnail}
              alt={thumbnailAlt ?? ""}
              fill
              priority
              sizes="(min-width: 1792px) 1000px, (min-width: 1536px) 945px, (min-width: 1280px) 840px, (min-width: 800px) 760px, 100vw"
              className={readerStyles.heroImage}
            />
          </div>
        ) : (
          cover && <div className={styles.cover}>{cover}</div>
        )}
        <div className={cx(readerStyles.articleBlock, thumbnail && readerStyles.articleBlockOverlap)}>
          <span className={styles.kicker}>
            {kicker}
            {draft && <DraftPill className={styles.draftPill} />}
          </span>
          <h1 className={readerStyles.title}>{title}</h1>
          <div className={readerStyles.metaLine}>
            <div className={readerStyles.metaRow}>
              <time dateTime={published} className={readerStyles.publishDate}>
                {formatLongDate(published)}
              </time>
            </div>
          </div>
          {meta}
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
          />
        </div>
      </header>
      <div className={readerStyles.prose}>{children}</div>
      {after}
    </article>
  );

  return (
    <div data-story-wide={mode === "focus" ? "true" : "false"}>
      {showToc && <TableOfContents />}
      {rail}
      <div className={mode === "explore" ? readerStyles.shellExplore : readerStyles.shellFocus}>
        <div className={cx(readerStyles.leftPane, paneVisible ? readerStyles.leftPaneVisible : readerStyles.leftPaneFading)}>
          <div className={readerStyles.contentWrapper}>
            {mode === "explore" ? (
              <div className={readerStyles.articleFrame} ref={frameRef}>
                {article}
              </div>
            ) : (
              article
            )}
          </div>
        </div>
        {mode === "explore" && (
          <div className={readerStyles.rightPane} ref={sideRef}>
            <div className={readerStyles.sidebarTabBar}>
              <div className={readerStyles.sidebarTabGroup}>
                <button
                  type="button"
                  className={cx(readerStyles.sidebarTab, tab === "explore" && readerStyles.sidebarTabActive)}
                  aria-current={tab === "explore" ? "true" : undefined}
                  onClick={() => setTab("explore")}
                >
                  Explore
                </button>
                <button
                  type="button"
                  className={cx(readerStyles.sidebarTab, tab === "comments" && readerStyles.sidebarTabActive)}
                  aria-current={tab === "comments" ? "true" : undefined}
                  onClick={() => setTab("comments")}
                >
                  Discussion
                </button>
              </div>
            </div>
            {tab === "explore" ? (
              <div className={styles.sidebar}>{sidebar}</div>
            ) : (
              <div className={readerStyles.sidebarComments}>
                <CommentSection
                  contentId={engagement.contentId}
                  seriesId={engagement.seriesId}
                  contentType={engagement.contentType}
                  user={engagement.user}
                  onRequestAuth={() => router.push(`/signin?next=${encodeURIComponent(pathname)}`)}
                />
              </div>
            )}
          </div>
        )}
      </div>
      <SidePanel engagement={engagement} explore={sidebar} exploreItems={exploreItems} hideTab={mode === "explore"} />
    </div>
  );
}

/** Story / Trail switch in the exploration header. Links, so each view has its own URL. */
export function ViewToggle({ slug, view }: { slug: string; view: "story" | "trail" }) {
  return (
    <div className={styles.seg} role="group" aria-label="View">
      <Link href={`/explore/${slug}`} className={styles.segBtn} aria-current={view === "story" ? "page" : undefined}>
        Story
      </Link>
      <Link href={`/explore/${slug}?view=trail`} className={styles.segBtn} aria-current={view === "trail" ? "page" : undefined}>
        Trail
      </Link>
    </div>
  );
}
