import Link from "next/link";
import type { OpenThreadStep } from "@/lib/trail";
import styles from "./WhereThisLeads.module.css";

/** End of the story: the trail's open threads. A thread that became its own
 *  exploration (`next`) links there. */
export function WhereThisLeads({
  threads,
  explorationTitles,
}: {
  threads: OpenThreadStep[];
  explorationTitles: Record<string, string>;
}) {
  if (threads.length === 0) return null;
  return (
    <section className={styles.leads} aria-labelledby="where-this-leads">
      <h2 id="where-this-leads" className={styles.heading}>
        Where this leads
      </h2>
      <ul className={styles.list}>
        {threads.map((t) => {
          const next = t.next && explorationTitles[t.next] ? t.next : null;
          return (
            <li key={t.n}>
              {next ? (
                <Link href={`/explore/${next}`} className={styles.card}>
                  <span className={styles.title}>{t.text}</span>
                  <span className={styles.note}>Explored in: {explorationTitles[next]}</span>
                </Link>
              ) : (
                <div className={`${styles.card} ${styles.open}`}>
                  <span className={styles.title}>{t.text}</span>
                  <span className={styles.note}>Not explored yet</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
