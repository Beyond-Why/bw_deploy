"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { MotifArt } from "@/components/explore/MotifArt";
import tones from "@/components/explore/tones.module.css";
import type { MotifName, Tone } from "@/lib/explore";
import styles from "./BannerStage.module.css";

export interface StageItem {
  key: string;
  /** "Log 03 · 5 Dec · Latest" */
  label: string;
  date: string;
  title: string;
  excerpt: string;
  href: string;
  photo: { src: string; alt: string } | null;
}

export interface StageStar {
  key: string;
  title: string;
  /** Columns from the left: whole = between two logs, .5 = beside a log. */
  pos: number;
}

interface Fallback {
  thumbnail: string | null;
  thumbnailAlt: string | null;
  motif: MotifName;
  tone: Tone;
}

/** A star between two logs sits halfway between their dots; one on the same
 *  day as a log (or newer than every log shown) sits just right of its dot. */
function starPlace(pos: number): React.CSSProperties {
  const k = Math.floor(pos);
  const beside = pos !== k || k === 0;
  return { "--at": beside ? k : k - 0.5, "--nudge": beside ? "24px" : "0px" } as React.CSSProperties;
}

const BIG_SIZES = "(min-width: 1100px) 680px, (min-width: 900px) 55vw, 100vw";

function Layer({ item, fallback, on, priority }: { item: StageItem | null; fallback: Fallback; on: boolean; priority?: boolean }) {
  const photo = item?.photo ?? (fallback.thumbnail ? { src: fallback.thumbnail, alt: fallback.thumbnailAlt ?? "" } : null);
  return (
    <div className={`${styles.layer} ${on ? styles.on : ""} ${tones[fallback.tone]}`} aria-hidden={!on}>
      {photo ? (
        <Image src={photo.src} alt={photo.alt} fill sizes={BIG_SIZES} priority={priority} className={styles.cover} />
      ) : (
        <MotifArt motif={fallback.motif} />
      )}
      {item && (
        <div className={styles.caption}>
          <span className={styles.capLabel}>{item.label}</span>
          <span className={styles.capTitle}>{item.title}</span>
          {item.excerpt && <p className={styles.capText}>{item.excerpt}</p>}
        </div>
      )}
    </div>
  );
}

/** The banner's big photo and caption (starting on the newest log), and the
 *  timeline of small photos under it. Hovering (pointer) or tapping (touch)
 *  a small photo switches the big one; leaving the timeline goes back to the
 *  newest. A click opens that log on the build page. Only the first big
 *  photo is preloaded; the others mount when the timeline is first touched. */
export function BannerStage({
  items,
  stars,
  current,
  fallback,
}: {
  items: StageItem[];
  stars: StageStar[];
  current: StageItem | null;
  fallback: Fallback;
}) {
  const [active, setActive] = useState<number | null>(null);
  const [armed, setArmed] = useState(false);
  // For touch: the pointer type, and whether the tapped photo was already
  // the big one when the finger went down (focus switches it before click).
  const pointer = useRef<{ type: string; wasOn: boolean }>({ type: "mouse", wasOn: false });

  const shown = active !== null ? items[active] : current;
  const show = (i: number | null) => {
    setArmed(true);
    setActive(i);
  };

  return (
    <div className={styles.stage} data-banner-stage data-shown={shown?.key ?? ""}>
      <Link
        href={shown?.href ?? "#"}
        className={styles.big}
        aria-label={shown ? `Open ${shown.label.replace(" · Latest", "")}: ${shown.title}` : "Open the build"}
      >
        <Layer item={current} fallback={fallback} on={shown?.key === current?.key} priority />
        {armed &&
          items
            .filter((it) => it.key !== current?.key)
            .map((it) => <Layer key={it.key} item={it} fallback={fallback} on={shown?.key === it.key} />)}
      </Link>

      {items.length > 0 && (
        <div className={styles.scroller}>
          <ol
            className={styles.film}
            style={{ "--n": Math.max(items.length, 2) } as React.CSSProperties}
            aria-label="Latest logs"
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") setActive(null);
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setActive(null);
            }}
          >
            {stars.map((s) => (
              <li key={s.key} className={styles.star} style={starPlace(s.pos)}>
                <Icon name="mark-star" size={14} />
                <span className={styles.starText}>
                  <span className="visually-hidden">Milestone: </span>
                  {s.title}
                </span>
              </li>
            ))}
            {items.map((it, i) => {
              const on = shown?.key === it.key;
              return (
                <li key={it.key} className={`${styles.item} ${on ? styles.current : ""}`}>
                  <span className={styles.dot} aria-hidden="true" />
                  <span className={styles.tick} aria-hidden="true" />
                  <Link
                    href={it.href}
                    className={styles.itemLink}
                    aria-label={`${it.label.replace(" · Latest", "")}: ${it.title}`}
                    aria-current={on ? "true" : undefined}
                    data-film-item={i}
                    onPointerDown={(e) => {
                      pointer.current = { type: e.pointerType, wasOn: on };
                    }}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse") show(i);
                    }}
                    onFocus={() => show(i)}
                    onClick={(e) => {
                      // Touch has no hover: the first tap switches, the next one opens.
                      if (pointer.current.type !== "mouse" && !pointer.current.wasOn) {
                        e.preventDefault();
                        show(i);
                      }
                      pointer.current = { type: "mouse", wasOn: false };
                    }}
                  >
                    <span className={`${styles.thumb} ${tones[fallback.tone]}`}>
                      {it.photo && (
                        <Image src={it.photo.src} alt="" fill sizes="(min-width: 900px) 160px, 104px" className={styles.cover} />
                      )}
                    </span>
                    <span className={styles.itemDate}>{it.date}</span>
                    <span className={styles.itemTitle}>{it.title}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
