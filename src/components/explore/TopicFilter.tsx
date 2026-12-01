"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import styles from "./TopicFilter.module.css";
import { HAS_EXPERIMENT, toTopicParam, topicFromParam, type TopicValue } from "./topics";

export type { TopicValue } from "./topics";

interface TopicState {
  value: TopicValue;
  topics: string[];
  select: (value: TopicValue) => void;
}

const TopicContext = createContext<TopicState | null>(null);

/** Holds the selected topic for TopicPills, TopicPicker (in the nav) and
 *  TopicScope. It wraps the whole site from the root layout. On the
 *  homepage a choice filters in place and mirrors to ?topic=; anywhere else
 *  it takes the reader to the homepage's feed with that topic. */
export function TopicFilterProvider({
  topics,
  initial = "all",
  children,
}: {
  topics: string[];
  initial?: TopicValue;
  children: React.ReactNode;
}) {
  const [value, setValue] = useState<TopicValue>(initial);
  const pathname = usePathname();
  const router = useRouter();

  // The layout can't read ?topic= on the server, so pick it up after hydration.
  useEffect(() => {
    if (pathname !== "/") return;
    setValue(topicFromParam(new URL(window.location.href).searchParams.get("topic"), topics));
  }, [pathname, topics]);

  const select = useCallback(
    (next: TopicValue) => {
      const param = toTopicParam(next);
      if (window.location.pathname !== "/") {
        router.push(param ? `/?topic=${param}#feed` : "/#feed");
        return;
      }
      setValue(next);
      const url = new URL(window.location.href);
      if (param) url.searchParams.set("topic", param);
      else url.searchParams.delete("topic");
      window.history.replaceState(window.history.state, "", url);
      document.getElementById("feed")?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [router],
  );

  return <TopicContext.Provider value={{ value, topics, select }}>{children}</TopicContext.Provider>;
}

function useTopics(): TopicState {
  const ctx = useContext(TopicContext);
  if (!ctx) throw new Error("Topic filter components must sit inside <TopicFilterProvider>.");
  return ctx;
}

/** The row of hairline topic pills. Sticks under the nav unless `sticky` is false. */
export function TopicPills({ sticky = true }: { sticky?: boolean }) {
  const { value, topics, select } = useTopics();
  const options: { value: TopicValue; label: string }[] = [
    { value: "all", label: "All" },
    ...topics.map((t) => ({ value: t, label: t })),
    { value: HAS_EXPERIMENT, label: "Has an experiment" },
  ];
  return (
    <div className={sticky ? `${styles.bar} ${styles.sticky}` : styles.bar}>
      <div className={styles.pills} role="group" aria-label="Filter by topic">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={styles.pill}
            aria-pressed={value === o.value}
            onClick={() => select(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Shows its children only when they match the selected topic. */
export function TopicScope({
  topic,
  hasExperiment = false,
  children,
}: {
  topic: string;
  hasExperiment?: boolean;
  children: React.ReactNode;
}) {
  const { value } = useTopics();
  const visible = value === "all" || (value === HAS_EXPERIMENT ? hasExperiment : value === topic);
  return visible ? <>{children}</> : null;
}

/** The nav's pill-shaped "All topics ▾" picker. Same state as TopicPills. */
export function TopicPicker() {
  const { value, topics, select } = useTopics();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const label = value === "all" ? "All topics" : value === HAS_EXPERIMENT ? "Has an experiment" : value;
  const options: { value: TopicValue; label: string }[] = [
    { value: "all", label: "All topics" },
    ...topics.map((t) => ({ value: t, label: t })),
    { value: HAS_EXPERIMENT, label: "Has an experiment" },
  ];

  return (
    <div className={styles.picker} ref={root}>
      <button
        type="button"
        className={styles.pickerButton}
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Topics: ${label}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{label}</span>
        <span className={styles.divider} aria-hidden="true" />
        <Icon name="act-chevron" size={14} />
      </button>
      {open && (
        <ul id={listId} className={styles.menu}>
          {options.map((o) => (
            <li key={o.value}>
              <button
                type="button"
                className={styles.option}
                aria-pressed={value === o.value}
                onClick={() => {
                  select(o.value);
                  setOpen(false);
                }}
              >
                {o.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
