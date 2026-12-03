"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import styles from "./Lightbox.module.css";

export interface Photo {
  src: string;
  alt: string;
}

/** Full-screen photos: arrows, Esc, swipe on touch. The image loads only
 *  when the lightbox is open. Focus moves in and goes back to the opener. */
export function Lightbox({
  photos,
  index,
  label,
  onIndex,
  onClose,
}: {
  photos: Photo[];
  index: number;
  label: string;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const startX = useRef<number | null>(null);
  const many = photos.length > 1;
  const go = (d: 1 | -1) => onIndex((index + d + photos.length) % photos.length);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    closeBtn.current?.focus();
    return () => {
      root.style.overflow = prev;
      opener?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && many) go(1);
      else if (e.key === "ArrowLeft" && many) go(-1);
      else if (e.key === "Tab") {
        // Keep focus inside the dialog.
        const f = dialog.current?.querySelectorAll<HTMLElement>("button");
        if (!f?.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const photo = photos[index];
  return createPortal(
    <div
      ref={dialog}
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      data-lightbox
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onPointerDown={(e) => {
        startX.current = e.pointerType === "mouse" ? null : e.clientX;
      }}
      onPointerUp={(e) => {
        if (startX.current === null || !many) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      <button ref={closeBtn} type="button" className={`${styles.btn} ${styles.close}`} aria-label="Close" onClick={onClose}>
        <Icon name="act-close" size={20} />
      </button>
      <figure className={styles.figure}>
        <div className={styles.frame}>
          <Image key={photo.src} src={photo.src} alt={photo.alt} fill sizes="100vw" className={styles.image} />
        </div>
        <figcaption className={styles.caption}>
          {photo.alt}
          {many && (
            <span className={styles.count}>
              {index + 1} / {photos.length}
            </span>
          )}
        </figcaption>
      </figure>
      {many && (
        <>
          <button type="button" className={`${styles.btn} ${styles.prev}`} aria-label="Previous photo" onClick={() => go(-1)}>
            <Icon name="act-go" size={20} className={styles.back} />
          </button>
          <button type="button" className={`${styles.btn} ${styles.next}`} aria-label="Next photo" onClick={() => go(1)}>
            <Icon name="act-go" size={20} />
          </button>
        </>
      )}
    </div>,
    document.body,
  );
}
