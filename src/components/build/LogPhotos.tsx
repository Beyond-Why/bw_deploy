"use client";

import Image from "next/image";
import { useState } from "react";
import { Lightbox, type Photo } from "./Lightbox";
import styles from "./LogPhotos.module.css";

const SIZES: Record<1 | 2 | 3, string> = {
  1: "(min-width: 900px) 300px, 50vw",
  2: "(min-width: 1200px) 360px, (min-width: 900px) 40vw, 50vw",
  3: "(min-width: 1200px) 240px, (min-width: 900px) 26vw, 33vw",
};

/** A log's photos: one beside the text (the parent places it), two side by
 *  side, three or more as a row of three with "+N" on the last. Any photo
 *  opens the lightbox with all of them. */
export function LogPhotos({ photos, label }: { photos: Photo[]; label: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (photos.length === 0) return null;
  const layout = Math.min(photos.length, 3) as 1 | 2 | 3;
  const shown = photos.slice(0, 3);
  const more = photos.length - 3;

  return (
    <>
      <ul className={`${styles.grid} ${styles[`n${layout}`]}`} data-log-photos>
        {shown.map((p, i) => (
          <li key={p.src}>
            <button
              type="button"
              className={styles.photo}
              aria-label={`Open photo ${i + 1} of ${photos.length}: ${p.alt}`}
              onClick={() => setOpen(i)}
            >
              <Image src={p.src} alt="" fill sizes={SIZES[layout]} className={styles.image} />
              {i === 2 && more > 0 && (
                <span className={styles.more} aria-hidden="true">
                  +{more}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {open !== null && (
        <Lightbox photos={photos} index={open} label={`Photos from ${label}`} onIndex={setOpen} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
