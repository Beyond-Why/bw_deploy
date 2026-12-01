"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/Icon";
import rowStyles from "./ClipCard.module.css";
import styles from "./ClipCarousel.module.css";

/** The Clips carousel: 5 at a time on desktop with arrow buttons; swipe on
 *  phones (the arrows hide there). */
export function ClipCarousel({ label, children }: { label: string; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 2);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    update();
    const el = track.current;
    el?.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const page = (dir: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className={styles.carousel} role="group" aria-label={label}>
      <div className={styles.arrows}>
        <button type="button" className={styles.arrow} aria-label="Previous clips" disabled={atStart} onClick={() => page(-1)}>
          <Icon name="act-go" size={18} className={styles.back} />
        </button>
        <button type="button" className={styles.arrow} aria-label="Next clips" disabled={atEnd} onClick={() => page(1)}>
          <Icon name="act-go" size={18} />
        </button>
      </div>
      <div ref={track} className={rowStyles.row}>
        {children}
      </div>
    </div>
  );
}
