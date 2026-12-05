"use client";

import { useState, type ReactNode } from "react";
import { BookmarkButton } from "./BookmarkButton";
import { LikeButton } from "./LikeButton";
import type { BookmarkMetadata } from "@/hooks/useBookmark";
import { ShareModal } from "@/components/ShareModal";
import styles from "./ActionBar.module.css";

function cx(...classes: Array<string | false | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/* ──────────────────────────────────────────────────────────────
   Action bar — Like, Comment, Bookmark (left), Share (right).
   Like and Bookmark are wired to the DB (see LikeButton/useLike and
   BookmarkButton/useBookmark); Comment and Share remain local UI
   state only, no persistence.
   ────────────────────────────────────────────────────────────── */
interface ActionBarProps {
  contentId: string;
  /** Engagement content type: "exploration" or "build". */
  contentType?: string;
  title: string;
  initialLikeCount: number;
  initialLiked: boolean;
  initialBookmarkCount: number;
  initialBookmarked: boolean;
  bookmarkMetadata: BookmarkMetadata;
  isAuthenticated: boolean;
  scrollPercent: number;
  onCommentClick: () => void;
  /** Shown beside the comment icon, e.g. "12 comments". */
  commentLabel?: string;
  /** Takes the right side (e.g. the Research trail button, or null); when
   *  given, Share joins the left group, icon only. */
  trailing?: ReactNode;
}

export function ActionBar({
  contentId,
  contentType = "episode",
  title,
  initialLikeCount,
  initialLiked,
  initialBookmarkCount,
  initialBookmarked,
  bookmarkMetadata,
  isAuthenticated,
  scrollPercent,
  onCommentClick,
  commentLabel,
  trailing,
}: ActionBarProps) {
  const [shareOpen, setShareOpen] = useState(false);
  const share = (
    <button
      type="button"
      className={cx(styles.actionBtn, styles.shareBtn)}
      aria-label="Share"
      title="Share"
      onClick={() => setShareOpen(true)}
    >
      <svg
        className={styles.actionIcon}
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <line x1="8.6" y1="10.5" x2="15.4" y2="6.5" />
        <line x1="8.6" y1="13.5" x2="15.4" y2="17.5" />
      </svg>
      {trailing === undefined && <span>Share</span>}
    </button>
  );

  return (
    <div className={styles.actionBar}>
      <div className={styles.actionGroupLeft}>
        <LikeButton
          contentId={contentId}
          contentType={contentType}
          initialCount={initialLikeCount}
          initialLiked={initialLiked}
          isAuthenticated={isAuthenticated}
          scrollPercent={scrollPercent}
        />

        <button
          type="button"
          className={styles.actionBtn}
          aria-label={commentLabel ? undefined : "Discussion"}
          title="Discussion"
          onClick={onCommentClick}
          data-comment-button
        >
          <svg
            className={cx(styles.actionIcon, styles.iconRotateOnHover)}
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
          {commentLabel && <span>{commentLabel}</span>}
        </button>

        <BookmarkButton
          contentId={contentId}
          contentType={contentType}
          initialCount={initialBookmarkCount}
          initialBookmarked={initialBookmarked}
          isAuthenticated={isAuthenticated}
          metadata={bookmarkMetadata}
          scrollPercent={scrollPercent}
        />
        {trailing !== undefined && share}
      </div>

      {trailing !== undefined ? (
        <div className={styles.actionGroupRight}>{trailing}</div>
      ) : (
        <div className={styles.actionGroupRight}>{share}</div>
      )}

      {shareOpen && (
        <ShareModal
          url={typeof window !== "undefined" ? window.location.href : ""}
          shareTitle={title}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
