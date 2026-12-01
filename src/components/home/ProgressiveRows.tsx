"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./ProgressiveRows.module.css";

/** The feed's rows: the first few render, more appear as the reader nears
 *  the end. Everything is in the server payload, so nothing is fetched. */
export function ProgressiveRows({ initial = 3, step = 2, children }: { initial?: number; step?: number; children: ReactNode }) {
  const rows = Children.toArray(children);
  const [shown, setShown] = useState(Math.min(initial, rows.length));
  const sentinel = useRef<HTMLDivElement>(null);
  const left = rows.length - shown;

  useEffect(() => {
    if (left <= 0 || !sentinel.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setShown((n) => Math.min(rows.length, n + step));
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(sentinel.current);
    return () => io.disconnect();
  }, [left, rows.length, step]);

  return (
    <>
      {rows.slice(0, shown)}
      {left > 0 && (
        <div ref={sentinel} className={styles.loading} role="status">
          More rows load as you scroll. Nothing repeats.
        </div>
      )}
    </>
  );
}
