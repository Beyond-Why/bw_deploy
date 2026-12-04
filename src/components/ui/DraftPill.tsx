import styles from "./DraftPill.module.css";

/** Marks draft content where drafts are visible (dev and previews). The
 *  badge sits in a thumbnail's top-left corner, like YouTube's "New". */
export function DraftPill({ className, badge = false }: { className?: string; badge?: boolean }) {
  const base = badge ? styles.badge : styles.pill;
  return <span data-draft-pill className={className ? `${base} ${className}` : base}>Draft</span>;
}
