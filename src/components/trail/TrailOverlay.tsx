"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import type { Trail } from "@/lib/trail";
import styles from "./TrailOverlay.module.css";

/** Starts (or reuses) the download of the canvas chunk: React Flow and dagre. */
export const loadTrailCanvas = () => import("./TrailCanvas");

const TrailCanvas = dynamic(() => loadTrailCanvas().then((m) => m.TrailCanvas), {
  ssr: false,
  loading: () => <div className={styles.loading}>Loading the trail…</div>,
});

const OPEN_EVENT = "bw:trail";

/** Opens the trail overlay on this page, optionally on step n. */
export function openTrail(n: number | null = null) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { n } }));
}

/** "#trail" → null, "#trail-step-4" → 4; anything else → undefined. */
function trailHash(hash: string): number | null | undefined {
  if (hash === "#trail") return null;
  const m = /^#trail-step-(\d+)$/.exec(hash);
  return m ? Number(m[1]) : undefined;
}

export interface TrailOverlayProps {
  trail: Trail;
  slug: string;
  title: string;
  anchors: number[];
  resourceHrefs: Record<string, string>;
  titles: Record<string, string>;
}

/**
 * The research trail: a full-screen dialog over the page (navbar, edge tab
 * and panel covered and inert). #trail and #trail-step-N open it; closing
 * returns to the same scroll position. The canvas code preloads once the
 * story has rendered and on hover/focus of the Research trail button.
 */
export function TrailOverlay({ trail, slug, title, anchors, resourceHrefs, titles }: TrailOverlayProps) {
  const [open, setOpen] = useState(false);
  const [initial, setInitial] = useState<number | null>(null);
  const [session, setSession] = useState(0);
  const scrollY = useRef(0);
  const returnTo = useRef<HTMLElement | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const escape = useRef<(() => boolean) | null>(null);
  const registerEscape = useCallback((fn: (() => boolean) | null) => {
    escape.current = fn;
  }, []);

  const show = useCallback((n: number | null) => {
    if (n !== null && !trail.steps.some((s) => s.n === n)) n = null;
    scrollY.current = window.scrollY;
    returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setInitial(n);
    setSession((k) => k + 1);
    setOpen(true);
    history.replaceState(history.state, "", `${location.pathname}${location.search}#${n === null ? "trail" : `trail-step-${n}`}`);
  }, [trail.steps]);

  const hide = useCallback((then?: () => void) => {
    setOpen(false);
    history.replaceState(history.state, "", `${location.pathname}${location.search}`);
    requestAnimationFrame(() => {
      if (then) then();
      else {
        window.scrollTo({ top: scrollY.current, behavior: "instant" });
        returnTo.current?.focus({ preventScroll: true });
      }
    });
  }, []);

  // Open from the URL on load, from in-page links, and from openTrail().
  useEffect(() => {
    const fromHash = () => {
      const n = trailHash(location.hash);
      if (n !== undefined) show(n);
    };
    fromHash();
    const onEvent = (e: Event) => show((e as CustomEvent<{ n: number | null }>).detail?.n ?? null);
    // Same-page links to #trail-step-N: open without the browser's jump.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank") return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname) return;
      const n = trailHash(url.hash);
      if (n === undefined) return;
      e.preventDefault();
      show(n);
    };
    window.addEventListener(OPEN_EVENT, onEvent);
    window.addEventListener("hashchange", fromHash);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener(OPEN_EVENT, onEvent);
      window.removeEventListener("hashchange", fromHash);
      document.removeEventListener("click", onClick, true);
    };
  }, [show]);

  // Preload the canvas once the story has rendered.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => void loadTrailCanvas());
    return () => cancel(id);
  }, []);

  // While open: everything else is inert, the page doesn't scroll, Esc closes.
  useEffect(() => {
    if (!open) return;
    const others = [...document.body.children].filter((el) => el !== root.current && !el.hasAttribute("inert"));
    others.forEach((el) => el.setAttribute("inert", ""));
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    closeButton.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (escape.current?.()) return;
      hide();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      others.forEach((el) => el.removeAttribute("inert"));
      html.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, hide]);

  const readStory = useCallback(
    (n: number) => {
      hide(() => {
        const el = document.getElementById(`trail-step-${n}`);
        if (el) el.scrollIntoView({ block: "start", behavior: "instant" });
        else window.scrollTo({ top: scrollY.current, behavior: "instant" });
      });
    },
    [hide],
  );

  if (!open) return null;
  return createPortal(
    <div ref={root} className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="trail-overlay-title" data-trail-overlay>
      <div className={styles.bar}>
        <button ref={closeButton} type="button" className={styles.close} onClick={() => hide()} aria-label="Close the research trail">
          <Icon name="act-close" size={20} />
        </button>
        <h2 id="trail-overlay-title" className={styles.heading}>
          <span className={styles.kicker}>Research trail</span>
          <span className={styles.sep} aria-hidden="true">
            ·
          </span>
          <span className={styles.name}>{title}</span>
        </h2>
        <button type="button" className={styles.back} onClick={() => hide()} aria-label="Back to the story">
          <Icon name="act-story" size={16} />
          <span>Back to the story</span>
        </button>
      </div>
      <TrailCanvas
        key={session}
        trail={trail}
        slug={slug}
        anchors={anchors}
        resourceHrefs={resourceHrefs}
        titles={titles}
        initialStep={initial}
        onReadStory={readStory}
        registerEscape={registerEscape}
      />
    </div>,
    document.body,
  );
}
