"use client";

import { Icon } from "@/components/icons/Icon";
import { useBookmark } from "@/hooks/useBookmark";
import styles from "./ExplorationCard.module.css";

/** The card's one control besides the link: saves the exploration (a
 *  bookmark with content type "exploration", keyed by its UUID). */
export function SaveButton({
  id,
  slug,
  title,
  topic,
  thumbnail,
  saved,
  signedIn,
  inline = false,
}: {
  id: string;
  slug: string;
  title: string;
  topic: string;
  thumbnail: string | null;
  saved: boolean;
  signedIn: boolean;
  /** inline: the small button at the end of the meta line, for touch devices. */
  inline?: boolean;
}) {
  const { bookmarked, toggle, loading } = useBookmark({
    contentId: id,
    contentType: "exploration",
    initialCount: 0,
    initialBookmarked: saved,
    isAuthenticated: signedIn,
    metadata: {
      contentTitle: title,
      contentUrl: `/explore/${slug}`,
      seriesSlug: slug,
      thumbnailUrl: thumbnail,
      contentCategory: topic,
    },
  });
  return (
    <button
      type="button"
      className={inline ? styles.saveInline : styles.save}
      aria-label={bookmarked ? `Saved: ${title}. Remove from saved` : `Save ${title} for later`}
      aria-pressed={bookmarked}
      disabled={loading}
      onClick={toggle}
    >
      <Icon name="act-save" size={inline ? 16 : 18} className={bookmarked ? styles.saved : undefined} />
    </button>
  );
}
