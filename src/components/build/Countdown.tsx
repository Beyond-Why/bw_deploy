"use client";

import { useSyncExternalStore } from "react";
import { daysBetween } from "@/lib/dates";
import { isoDayIn } from "@/lib/today";
import styles from "./Countdown.module.css";

/** Today in the site's time zone (Asia/Kolkata), YYYY-MM-DD. A string, so
 *  the snapshot is stable between renders. */
function localToday(): string {
  return isoDayIn(new Date());
}

const subscribe = () => () => {};

/** Days to a target date, or "N days late" once it has passed (the caller
 *  only passes milestones that aren't done). It depends on the reader's
 *  today, so it renders nothing on the server and fills in after hydration. */
export function Countdown({ target, variant = "hero" }: { target: string; variant?: "hero" | "inline" }) {
  const today = useSyncExternalStore(subscribe, localToday, () => null);

  if (!today) {
    return <span className={variant === "inline" ? styles.placeholder : styles.heroPlaceholder} aria-hidden="true" />;
  }
  const days = daysBetween(today, target);
  const late = days < 0;
  const n = Math.abs(days);
  const unit = n === 1 ? "day" : "days";

  if (variant === "inline") {
    if (late) return <span>{`${n} ${unit} late`}</span>;
    return <span>{days > 1 ? `in ${days} days` : days === 1 ? "tomorrow" : "today"}</span>;
  }

  return (
    <span className={styles.hero}>
      <span className={styles.num}>{n}</span> <span className={styles.unit}>{late ? `${unit} late` : unit}</span>
    </span>
  );
}
