import Link from "next/link";
import { Icon } from "@/components/icons/Icon";
import type { BuildLog, Milestone } from "@/lib/build";
import { buildNumber } from "@/lib/build";
import { formatDayMonth } from "@/lib/dates";
import styles from "./Timeline.module.css";

export interface TimelineEntry {
  key: string;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  kind: "milestone" | "log";
  href?: string;
  notes?: { expected?: string; happened?: string; broke?: string };
}

/** Done milestones and logs, oldest first. Future milestones never appear. */
export function buildTimeline(milestones: Milestone[], logs: BuildLog[], { notes = false } = {}): TimelineEntry[] {
  const entries: TimelineEntry[] = [
    ...milestones
      .filter((m) => m.done)
      .map((m): TimelineEntry => ({ key: `m-${m.date}-${m.title}`, date: m.date, title: m.title, kind: "milestone", href: m.href })),
    ...logs.map(
      (l): TimelineEntry => ({
        key: `l-${l.slug}`,
        date: l.date,
        title: `Log ${buildNumber(l.n)} · ${l.title}`,
        kind: "log",
        href: l.href,
        notes: notes ? { expected: l.expected, happened: l.happened, broke: l.broke } : undefined,
      }),
    ),
  ];
  // Same day: the milestone first, then the log.
  return entries.sort((a, b) => a.date.localeCompare(b.date) || (a.kind === b.kind ? 0 : a.kind === "milestone" ? -1 : 1));
}

function Mark({ kind }: { kind: TimelineEntry["kind"] }) {
  return (
    <span className={styles.mark} aria-hidden="true">
      {kind === "milestone" ? <Icon name="mark-star" size={20} className={styles.star} /> : <span className={styles.dot} />}
    </span>
  );
}

const kindWord = (e: TimelineEntry) => <span className="visually-hidden">{e.kind === "milestone" ? "Milestone: " : ""}</span>;

interface TimelineProps {
  /** Oldest first (as buildTimeline returns them). */
  entries: TimelineEntry[];
  /** across: the latest few points, newest on the left. down: newest at the top, with notes. */
  direction?: "across" | "down";
  /** across: how many of the latest points to show. */
  max?: number;
  /** down only: titles without notes, for the phone build banner. */
  compact?: boolean;
  label?: string;
}

/** Build timeline: a star for a milestone, a circle for a log, one solid
 *  line. Only what has happened; the countdown says what's next. The marks
 *  sit on var(--timeline-bg), which the parent sets to its background. */
export function Timeline({ entries, direction = "across", max = 5, compact = false, label = "Build timeline" }: TimelineProps) {
  if (entries.length === 0) return null;

  if (direction === "across") {
    const shown = entries.slice(-max).reverse();
    return (
      <ol className={styles.track} style={{ "--cols": shown.length } as React.CSSProperties} aria-label={label}>
        {shown.map((e) => {
          // Only logs link; a milestone is plain text.
          const href = e.kind === "log" ? e.href : undefined;
          const body = (
            <>
              <Mark kind={e.kind} />
              <span className={styles.date}>{formatDayMonth(e.date)}</span>
              <span className={styles.title}>
                {kindWord(e)}
                {e.title}
              </span>
            </>
          );
          return (
            <li key={e.key} className={`${styles.node} ${e.kind === "milestone" ? styles.ms : ""}`}>
              {href ? (
                <Link href={href} className={styles.nodeLink}>
                  {body}
                </Link>
              ) : (
                <div className={styles.nodeLink}>{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    );
  }

  const rows = [...entries].reverse().slice(0, compact ? max : undefined);
  return (
    <ol className={`${styles.down} ${compact ? styles.compact : ""}`} aria-label={label}>
      {rows.map((e) => {
        const href = e.kind === "log" ? e.href : undefined;
        const title = (
          <span className={styles.rowTitle}>
            {kindWord(e)}
            {e.title}
          </span>
        );
        return (
          <li
            key={e.key}
            className={`${styles.row} ${e.kind === "milestone" ? styles.ms : ""}`}
          >
            <span className={styles.rowDate}>{formatDayMonth(e.date)}</span>
            <span className={styles.rail}>
              <Mark kind={e.kind} />
            </span>
            <div className={styles.body}>
              {href ? (
                <Link href={href} className={styles.rowLink}>
                  {title}
                </Link>
              ) : (
                title
              )}
              {!compact && e.notes?.expected && (
                <span className={styles.note}>
                  <b>Expected</b>
                  {e.notes.expected}
                </span>
              )}
              {!compact && e.notes?.happened && (
                <span className={styles.note}>
                  <b>Happened</b>
                  {e.notes.happened}
                </span>
              )}
              {!compact && e.notes?.broke && (
                <span className={styles.note}>
                  <b>Broke</b>
                  {e.notes.broke}
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
