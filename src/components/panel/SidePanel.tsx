"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CommentSection } from "@/components/comments/CommentSection";
import type { StoryEngagement } from "@/components/explore/story/StoryReader";
import { Icon } from "@/components/icons/Icon";
import styles from "./SidePanel.module.css";

export type PanelTab = "explore" | "discussion";

const OPEN_EVENT = "side-panel-open";
const MOUNT_EVENT = "side-panel-mounted";
const PANEL_ID = "side-panel";
const MS = 250;
const EASE = "cubic-bezier(0.2, 0.7, 0.2, 1)";

/** Opens the page's side panel (or the phone sheet) from anywhere. */
export function openSidePanel(tab?: PanelTab) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { tab } }));
}

/** Tells the navbar whether this page has an Explore tab (its phone compass). */
export function onSidePanelMount(cb: (explore: boolean) => void) {
  cb(document.documentElement.dataset.panelExplore === "true");
  const fn = (e: Event) => cb((e as CustomEvent<{ explore: boolean }>).detail.explore);
  window.addEventListener(MOUNT_EVENT, fn);
  return () => window.removeEventListener(MOUNT_EVENT, fn);
}

type Phase = "closed" | "opening" | "open" | "closing";

const FOCUSABLE = 'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

const isPhone = () => window.matchMedia("(max-width: 767px)").matches;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const visible = (el: HTMLElement) => el.getClientRects().length > 0;

function setHash(hash: string) {
  const url = window.location.pathname + window.location.search + hash;
  window.history.replaceState(window.history.state, "", url);
}

/** The panel's box starts as the tab's box: an inset clip of the full panel. */
function tabClip(tab: HTMLElement, panel: HTMLElement) {
  const t = tab.getBoundingClientRect();
  const p = panel.getBoundingClientRect();
  const top = Math.max(0, t.top - p.top);
  const bottom = Math.max(0, p.bottom - t.bottom);
  const left = Math.max(0, p.width - t.width);
  return `inset(${top}px 0px ${bottom}px ${left}px round 12px 0px 0px 12px)`;
}

/** The side panel for builds (Discussion) and explorations (Explore |
 *  Discussion): a tab on the right edge that grows into a 440px panel over
 *  the page; a bottom sheet on phones. `#discussion` / `#explore` open it. */
export function SidePanel({
  engagement,
  explore,
  hideTab = false,
  exploreItems = 2,
}: {
  engagement: StoryEngagement;
  /** The Explore tab's content; builds have none. */
  explore?: ReactNode;
  /** Hides the edge tab (the exploration's Full mode has its own sidebar). */
  hideTab?: boolean;
  /** Items in the Explore tab; under 2, the panel opens on Discussion. */
  exploreItems?: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const hasExplore = explore != null;
  const exploreFirst = hasExplore && exploreItems >= 2;
  const [phase, setPhase] = useState<Phase>("closed");
  const [tab, setTab] = useState<PanelTab>(exploreFirst ? "explore" : "discussion");
  const [armed, setArmed] = useState(false);
  const [count, setCount] = useState(engagement.commentCount);
  const tabRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const anims = useRef<Animation[]>([]);
  const drag = useRef<{ y: number; dy: number; t: number } | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const tabNow = useRef(tab);
  tabNow.current = tab;

  const open = useCallback(
    (next?: PanelTab) => {
      const t: PanelTab = next === "explore" && !hasExplore ? "discussion" : next ?? tabNow.current;
      setTab(t);
      setArmed(true);
      setHash(`#${t}`);
      if (phaseRef.current === "open" || phaseRef.current === "opening") return;
      opener.current = document.activeElement as HTMLElement | null;
      setPhase("opening");
    },
    [hasExplore],
  );

  const close = useCallback(() => {
    if (phaseRef.current === "closed" || phaseRef.current === "closing") return;
    setHash("");
    setPhase("closing");
  }, []);

  const pick = (t: PanelTab) => {
    setTab(t);
    setHash(`#${t}`);
  };

  // Outside buttons, the URL hash, and the navbar's compass.
  useEffect(() => {
    const onOpen = (e: Event) => open((e as CustomEvent<{ tab?: PanelTab }>).detail?.tab);
    const fromHash = () => {
      const h = window.location.hash;
      if (h === "#discussion") open("discussion");
      else if (h === "#explore" && hasExplore) open("explore");
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    window.addEventListener("hashchange", fromHash);
    fromHash();
    document.documentElement.dataset.panelExplore = String(hasExplore);
    window.dispatchEvent(new CustomEvent(MOUNT_EVENT, { detail: { explore: hasExplore } }));
    return () => {
      delete document.documentElement.dataset.panelExplore;
      window.removeEventListener(OPEN_EVENT, onOpen);
      window.removeEventListener("hashchange", fromHash);
      window.dispatchEvent(new CustomEvent(MOUNT_EVENT, { detail: { explore: false } }));
    };
  }, [open, hasExplore]);

  // Animations: the tab's box grows into the panel (desktop), the sheet
  // slides up (phones), a plain fade with reduced motion.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const body = bodyRef.current;
    const dim = dimRef.current;
    const tabEl = tabRef.current;
    if (!panel || !body || !dim) return;
    if (phase === "closed") {
      // Only now that the panel is hidden: cancelling earlier would paint the
      // full panel and dim for a frame (the old close glitch).
      const was = anims.current;
      anims.current = [];
      if (was.length === 0) return;
      was.forEach((a) => a.cancel());
      // The panel has shrunk into the tab's box; the tab takes over and its
      // icons fade back in.
      if (tabEl && visible(tabEl) && !reduced()) {
        tabEl.animate([{ color: "transparent" }, {}], { duration: 100, easing: "ease-out" });
      }
      return;
    }
    if (phase !== "opening" && phase !== "closing") return;
    anims.current.forEach((a) => a.cancel());
    const opening = phase === "opening";
    const phone = isPhone();
    const tabShown = !!tabEl && visible(tabEl);
    const run: Animation[] = [];
    // Closing plays the opening backwards: same curve, mirrored in time.
    const direction: PlaybackDirection = opening ? "normal" : "reverse";
    const fade = [{ opacity: 0 }, { opacity: 1 }];

    if (reduced()) {
      run.push(panel.animate(fade, { duration: 150, direction, fill: "both" }));
      run.push(dim.animate(fade, { duration: 150, direction, fill: "both" }));
      if (tabShown) run.push(tabEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, direction, fill: "both" }));
    } else if (phone || !tabShown) {
      const away = phone ? "translateY(100%)" : "translateX(100%)";
      const dragged = drag.current ? `translateY(${drag.current.dy}px)` : null;
      // A dragged sheet closes from where the finger let go.
      const frames = dragged && !opening ? [{ transform: away }, { transform: dragged }] : [{ transform: away }, { transform: "none" }];
      run.push(panel.animate(frames, { duration: MS, easing: EASE, direction, fill: "both" }));
      run.push(dim.animate(fade, { duration: MS, direction, fill: "both" }));
    } else {
      const clip = tabClip(tabEl, panel);
      const full = "inset(0px 0px 0px 0px round 0px 0px 0px 0px)";
      run.push(panel.animate([{ clipPath: clip }, { clipPath: full }], { duration: MS, easing: EASE, direction, fill: "both" }));
      run.push(dim.animate(fade, { duration: MS, direction, fill: "both" }));
      if (opening) {
        // Tab content out in the first 100ms; panel content in over the last 120ms.
        run.push(tabEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100, fill: "both" }));
        run.push(body.animate(fade, { duration: 120, delay: MS - 120, fill: "both" }));
      } else {
        // Content out over the first 120ms; the tab stays hidden until the
        // shrink ends (see phase "closed" above).
        run.push(tabEl.animate([{ opacity: 0 }, { opacity: 0 }], { duration: MS, fill: "both" }));
        run.push(body.animate(fade, { duration: 120, direction: "reverse", fill: "both" }));
      }
    }
    drag.current = null;
    panel.style.transform = "";
    anims.current = run;

    if (opening) closeRef.current?.focus({ preventScroll: true });
    else {
      const back = opener.current && document.contains(opener.current) && visible(opener.current) ? opener.current : tabShown ? tabEl : null;
      back?.focus({ preventScroll: true });
    }

    let done = false;
    Promise.all(run.map((a) => a.finished))
      .then(() => {
        if (!done) setPhase(opening ? "open" : "closed");
      })
      .catch(() => {});
    return () => {
      done = true;
    };
  }, [phase]);

  // While open: Esc closes, Tab stays inside, the page doesn't scroll.
  useEffect(() => {
    if (phase === "closed") return;
    const onKey = (e: KeyboardEvent) => {
      const panel = panelRef.current;
      if (!panel) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab") return;
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(visible);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!panel.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [phase, close]);

  const locked = phase !== "closed";
  useEffect(() => {
    if (!locked) return;
    const root = document.documentElement;
    const prev = { overflow: root.style.overflow, gutter: root.style.scrollbarGutter };
    // Keep the scrollbar's space only if there was a scrollbar, so the page
    // neither loses nor gains width.
    if (root.scrollHeight > root.clientHeight) root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = prev.overflow;
      root.style.scrollbarGutter = prev.gutter;
    };
  }, [locked]);

  // Phones: drag the sheet down by its handle or header to close it.
  const onDragStart = (e: React.PointerEvent) => {
    if (!isPhone() || phase !== "open" || (e.target as HTMLElement).closest("button")) return;
    drag.current = { y: e.clientY, dy: 0, t: e.timeStamp };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onDragMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !panelRef.current) return;
    d.dy = Math.max(0, e.clientY - d.y);
    panelRef.current.style.transform = `translateY(${d.dy}px)`;
  };
  const onDragEnd = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !panelRef.current) return;
    const fast = d.dy / Math.max(1, e.timeStamp - d.t) > 0.5;
    if (d.dy > 100 || (fast && d.dy > 20)) close();
    else {
      panelRef.current.animate([{ transform: `translateY(${d.dy}px)` }, { transform: "none" }], { duration: 150, easing: EASE });
      panelRef.current.style.transform = "";
      drag.current = null;
    }
  };

  const signIn = () => router.push(`/signin?next=${encodeURIComponent(pathname)}`);
  const shown = phase !== "closed";
  const discussionLabel = `Discussion · ${count}`;

  return (
    <>
      {!hideTab && (
        <button
          ref={tabRef}
          type="button"
          className={`${styles.tab} ${phase === "open" ? styles.away : ""}`}
          aria-expanded={shown}
          aria-controls={PANEL_ID}
          aria-label={hasExplore ? `Explore and discussion, ${count} comments` : `Discussion, ${count} comments`}
          data-panel-tab
          onPointerEnter={() => setArmed(true)}
          onFocus={() => setArmed(true)}
          onClick={() => open()}
        >
          {hasExplore && (
            <>
              <Icon name="nav-explore" size={18} />
              <span className={styles.vertical}>Explore</span>
              <span className={styles.rule} />
            </>
          )}
          <Icon name="act-discuss" size={18} />
          <span className={styles.vertical}>{count}</span>
        </button>
      )}

      <div ref={dimRef} className={styles.dim} hidden={!shown} onClick={close} data-panel-dim />

      <div
        ref={panelRef}
        id={PANEL_ID}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label={hasExplore ? "Explore and discussion" : "Discussion"}
        hidden={!shown}
        data-side-panel={shown ? phase : undefined}
        data-tab={tab}
      >
        <div ref={bodyRef} className={styles.inner}>
          <div className={styles.head} onPointerDown={onDragStart} onPointerMove={onDragMove} onPointerUp={onDragEnd} onPointerCancel={onDragEnd}>
            <span className={styles.grab} aria-hidden="true" />
            <div className={styles.headRow}>
              {hasExplore ? (
                <div className={styles.tabs} role="tablist" aria-label="Panel">
                  <button type="button" role="tab" id="panel-tab-explore" aria-selected={tab === "explore"} aria-controls="panel-explore" className={styles.pill} onClick={() => pick("explore")}>
                    Explore
                  </button>
                  <button type="button" role="tab" id="panel-tab-discussion" aria-selected={tab === "discussion"} aria-controls="panel-discussion" className={styles.pill} onClick={() => pick("discussion")}>
                    {discussionLabel}
                  </button>
                </div>
              ) : (
                <h2 className={styles.title}>
                  Discussion <span className={styles.count}>· {count}</span>
                </h2>
              )}
              <button ref={closeRef} type="button" className={styles.close} aria-label="Close" onClick={close}>
                <Icon name="act-close" size={20} />
              </button>
            </div>
          </div>

          <div className={styles.scroll}>
            {hasExplore && (
              <div id="panel-explore" role="tabpanel" aria-labelledby="panel-tab-explore" hidden={tab !== "explore"} className={styles.pane} data-panel-explore>
                {explore}
              </div>
            )}
            <div
              id="panel-discussion"
              {...(hasExplore ? { role: "tabpanel", "aria-labelledby": "panel-tab-discussion" } : {})}
              hidden={tab !== "discussion"}
              className={styles.pane}
              data-panel-discussion
            >
              {armed && (
                <CommentSection
                  variant="panel"
                  contentId={engagement.contentId}
                  seriesId={engagement.seriesId}
                  contentType={engagement.contentType}
                  user={engagement.user}
                  onRequestAuth={signIn}
                  onTotalChange={setCount}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
