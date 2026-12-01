import type { Trail } from "@/lib/trail";
import { StepCard } from "./StepCard";
import styles from "./TrailList.module.css";

/** ?view=trail for now: every step as a card, top to bottom, with
 *  #step-N anchors. The React Flow canvas replaces it on wide screens later. */
export function TrailList({ slug, trail, explorationTitles }: { slug: string; trail: Trail; explorationTitles: Record<string, string> }) {
  return (
    <ol className={styles.list} aria-label="Trail">
      {trail.steps.map((step) => (
        <li key={step.n} className={styles.item}>
          <StepCard step={step} trail={trail} slug={slug} variant="list" explorationTitles={explorationTitles} />
        </li>
      ))}
    </ol>
  );
}
