"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import type { QuickQuestionData } from "@/lib/explore";
import { Thumbnail } from "./ExplorationCard";
import styles from "./QuickQuestions.module.css";

const LINK_ICON: Record<QuickQuestionData["links"][number]["type"], IconName> = {
  exploration: "act-story",
  build: "build",
  step: "step-experiment",
};

/** Authored questions on a surface. A row opens in place to its hook and
 *  "Find out in" links; one open at a time; #q-<slug> opens that row. */
export function QuickQuestions({ items }: { items: QuickQuestionData[] }) {
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const fromHash = () => {
      const m = /^#q-(.+)$/.exec(window.location.hash);
      if (m && items.some((q) => q.slug === m[1])) setOpen(m[1]);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [items]);

  if (items.length === 0) return null;
  return (
    <ul className={`${styles.group} ${open ? styles.hasOpen : ""}`}>
      {items.slice(0, 5).map((q) => {
        const isOpen = open === q.slug;
        const panelId = `q-${q.slug}-panel`;
        return (
          <li key={q.slug} id={`q-${q.slug}`} className={`${styles.item} ${isOpen ? styles.isOpen : ""}`}>
            <button
              type="button"
              className={styles.row}
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpen(isOpen ? null : q.slug)}
            >
              <span className={styles.q}>{q.question}</span>
              <Icon name="act-chevron" size={16} className={`${styles.chevron} ${isOpen ? styles.up : ""}`} />
            </button>
            <div id={panelId} className={styles.panel} hidden={!isOpen}>
              <p className={styles.hook}>
                <span aria-hidden="true">“</span>
                {q.hook}
                <span aria-hidden="true">”</span>
              </p>
              <span className={styles.findLabel}>Find out in</span>
              <ul className={styles.links}>
                {q.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className={styles.link}>
                      <span className={styles.linkThumb}>
                        {l.art ? (
                          <Thumbnail data={l.art} sizes="96px" />
                        ) : (
                          <Icon name={LINK_ICON[l.type]} size={18} className={styles.linkIcon} />
                        )}
                      </span>
                      <span className={styles.linkText}>
                        <span className={styles.linkTitle}>{l.title}</span>
                        {l.meta && <span className={styles.linkMeta}>{l.meta}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
