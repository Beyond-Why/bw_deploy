import Link from "next/link";
import { CardGrid, ExplorationCard } from "@/components/explore/ExplorationCard";
import { Icon } from "@/components/icons/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getExplorations, getTopics, toExplorationCard } from "@/lib/loaders";
import { todayIso } from "@/lib/today";
import styles from "./not-found.module.css";

/** A dead end on the trail: what happened, the way home, and the newest
 *  explorations to carry on with. */
export default async function NotFound() {
  let latest: Awaited<ReturnType<typeof getExplorations>> = [];
  let topics: Awaited<ReturnType<typeof getTopics>> = [];
  try {
    [latest, topics] = await Promise.all([getExplorations(), getTopics()]);
  } catch {
    // The page still says what happened without the cards.
  }
  const today = todayIso();

  return (
    <div className={styles.page}>
      <div className={styles.trail} aria-hidden="true">
        <span className={styles.dot} />
        <span className={styles.line} />
      </div>
      <section className={styles.node}>
        <p className={styles.kicker}>
          <Icon name="step-dead-end" size={16} />
          404 · Dead end
        </p>
        <h1 className={styles.title}>This trail goes nowhere.</h1>
        <p className={styles.teaser}>
          The page moved, or it never existed. Every good question runs into a few of these.
        </p>
        <Link href="/" className={styles.home}>
          Back to the homepage
        </Link>
      </section>

      {latest.length > 0 && (
        <section className={styles.more} aria-labelledby="nf-more">
          <SectionHeading id="nf-more" label="Pick up another trail" />
          <CardGrid>
            {latest.slice(0, 3).map((e) => (
              <ExplorationCard key={e.meta.slug} data={toExplorationCard(e, topics, today)} headingLevel="h3" />
            ))}
          </CardGrid>
        </section>
      )}
    </div>
  );
}
