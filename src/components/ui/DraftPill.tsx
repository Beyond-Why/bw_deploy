import styles from "./DraftPill.module.css";

/** Marks draft content where drafts are visible (dev and previews). */
export function DraftPill({ className }: { className?: string }) {
  return <span className={className ? `${styles.pill} ${className}` : styles.pill}>Draft</span>;
}
