"use client";

import { useEffect, useState, type ReactNode } from "react";

export interface LogListRow {
  key: string;
  /** Logs count towards "Show earlier logs"; milestones always show. */
  kind: "log" | "milestone";
  /** The row's id, e.g. "log-03". */
  id?: string;
  className: string;
  node: ReactNode;
}

const STEP = 5;

/** The build log, newest first: the newest 5 logs, then "Show N earlier
 *  logs" adds 5 more in place. A link to a hidden #log-NN opens up to it. */
export function LogList({ rows, className, moreClassName }: { rows: LogListRow[]; className: string; moreClassName: string }) {
  const [shown, setShown] = useState(STEP);
  const logIds = rows.filter((r) => r.kind === "log").map((r) => r.id);
  const total = logIds.length;

  useEffect(() => {
    const reveal = () => {
      const id = window.location.hash.slice(1);
      const i = logIds.indexOf(id);
      if (i < 0) return;
      setShown((s) => (i >= s ? Math.ceil((i + 1) / STEP) * STEP : s));
      // After the newly shown rows have rendered.
      requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView()));
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  let n = 0;
  const left = total - shown;
  return (
    <>
      <ol className={className}>
        {rows.map((r) => {
          const hidden = r.kind === "log" && n++ >= shown;
          return (
            <li key={r.key} id={r.id} className={r.className} hidden={hidden}>
              {r.node}
            </li>
          );
        })}
      </ol>
      {left > 0 && (
        <div className={moreClassName}>
          <button type="button" onClick={() => setShown((s) => s + STEP)}>
            Show {Math.min(left, STEP)} earlier {Math.min(left, STEP) === 1 ? "log" : "logs"}
          </button>
        </div>
      )}
    </>
  );
}
