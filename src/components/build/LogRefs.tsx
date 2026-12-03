import Link from "next/link";
import { Thumbnail } from "@/components/explore/ExplorationCard";
import { Icon, type IconName } from "@/components/icons/Icon";
import type { LogRef } from "@/lib/loaders";
import styles from "./LogRefs.module.css";

/** "Worth a look" for one log: a margin column of small cards from 1200px,
 *  a row of pills under the log below that. */
export function LogRefs({ refs }: { refs: LogRef[] }) {
  if (refs.length === 0) return null;
  return (
    <aside className={styles.refs} aria-label="Worth a look">
      <span className={styles.head} aria-hidden="true">
        Worth a look
      </span>
      <ul className={styles.list}>
        {refs.map((r) => (
          <li key={r.key}>
            {r.kind === "exploration" ? (
              <Link href={r.href} className={`${styles.ref} ${styles.exp}`}>
                <span className={styles.thumb}>
                  <Thumbnail data={r.card} sizes="96px" />
                </span>
                <Icon name="nav-explore" size={16} className={styles.icon} />
                <span className={styles.body}>
                  <span className={styles.title}>{r.title}</span>
                  <span className={styles.source}>{r.meta}</span>
                </span>
              </Link>
            ) : r.href ? (
              <a href={r.href} className={styles.ref} target="_blank" rel="noopener noreferrer">
                <Icon name={r.icon as IconName} size={16} className={styles.icon} />
                <span className={styles.body}>
                  <span className={styles.title}>{r.title}</span>
                  <span className={styles.source}>
                    {r.source} <span aria-hidden="true">↗</span>
                    <span className="visually-hidden"> (opens in a new tab)</span>
                  </span>
                </span>
              </a>
            ) : (
              <span className={styles.ref}>
                <Icon name={r.icon as IconName} size={16} className={styles.icon} />
                <span className={styles.body}>
                  <span className={styles.title}>{r.title}</span>
                  <span className={styles.source}>{r.source}</span>
                </span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </aside>
  );
}
