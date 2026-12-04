import Link from "next/link";
import { Thumbnail } from "@/components/explore/ExplorationCard";
import { DraftPill } from "@/components/ui/DraftPill";
import type { MotifName, Tone } from "@/lib/explore";
import styles from "./ExplorePane.module.css";

export interface CompactItem {
  key: string;
  href: string;
  title: string;
  /** Grey line under the title. */
  meta: string;
  thumbnail: string | null;
  motif: MotifName;
  tone: Tone;
  draft?: boolean;
}

/** "The build this feeds": a full-width 16:9 photo card. */
function BuildCard({ item }: { item: CompactItem }) {
  return (
    <li>
      <Link href={item.href} className={styles.card} data-compact-card={item.key}>
        <Thumbnail data={item} sizes="(max-width: 767px) 100vw, 400px" />
        <span className={styles.cardTitle}>{item.title}</span>
        <span className={styles.meta}>
          {item.draft && <DraftPill className={styles.draft} />}
          {item.meta}
        </span>
      </Link>
    </li>
  );
}

function Row({ item }: { item: CompactItem }) {
  return (
    <li>
      <Link href={item.href} className={styles.row} data-compact-card={item.key}>
        <span>
          <Thumbnail data={item} sizes="(max-width: 767px) 140px, 168px" />
        </span>
        <span className={styles.text}>
          <span className={styles.title}>{item.title}</span>
          <span className={styles.meta}>
            {item.draft && <DraftPill className={styles.draft} />}
            {item.meta}
          </span>
        </span>
      </Link>
    </li>
  );
}

/** The side panel's Explore tab on an exploration: the build it feeds,
 *  then up to 5 more explorations. */
export function ExplorePane({ builds, explorations }: { builds: CompactItem[]; explorations: CompactItem[] }) {
  return (
    <div className={styles.pane}>
      {builds.length > 0 && (
        <section aria-labelledby="pane-build-heading">
          <h2 id="pane-build-heading" className={styles.heading}>
            The build this feeds
          </h2>
          <ul className={styles.list}>
            {builds.map((b) => (
              <BuildCard key={b.key} item={b} />
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="pane-more-heading">
        <h2 id="pane-more-heading" className={styles.heading}>
          Keep exploring
        </h2>
        {explorations.length === 0 ? (
          <p className={styles.empty}>This is the only one so far.</p>
        ) : (
          <ul className={styles.list}>
            {explorations.map((e) => (
              <Row key={e.key} item={e} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
