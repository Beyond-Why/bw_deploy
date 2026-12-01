"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { STEP_ICON } from "@/components/icons/iconPaths";
import { trailStepHref } from "@/lib/explore";
import type { Step } from "@/lib/trail";
import styles from "./TrailRail.module.css";

export interface RailStep {
  n: number;
  kind: Step["kind"];
  label: string;
}

/** The trail's steps down the left of the story (wide screens). The step
 *  whose card was last scrolled past is highlighted; each links to the
 *  trail view. Steps the story doesn't show are dimmed. */
export function TrailRail({ steps, inStory, slug }: { steps: RailStep[]; inStory: number[]; slug: string }) {
  const [current, setCurrent] = useState<number | null>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let active: number | null = null;
      for (const el of document.querySelectorAll<HTMLElement>("[data-step]")) {
        if (el.getBoundingClientRect().top < line) active = Number(el.dataset.step);
      }
      setCurrent(active);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    // Capture: Explore mode scrolls an inner pane, not the window.
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener("scroll", onScroll, { capture: true });
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const shown = new Set(inStory);
  return (
    <nav className={styles.rail} aria-label="Trail steps">
      <span className={styles.heading}>The trail</span>
      <ol className={styles.list}>
        {steps.map((s) => (
          <li key={s.n}>
            <a
              href={trailStepHref(slug, s.n)}
              className={`${styles.item} ${current === s.n ? styles.on : ""} ${shown.has(s.n) ? "" : styles.off}`}
              aria-current={current === s.n ? "step" : undefined}
            >
              <span className={styles.n}>{s.n}</span>
              <Icon name={STEP_ICON[s.kind]} size={14} className={styles.icon} />
              <span className={styles.text}>{s.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
