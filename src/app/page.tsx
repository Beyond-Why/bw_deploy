import type { Metadata } from "next";
import type { ReactNode } from "react";
import { HeroSection } from "@/components/HeroSection";
import { BuildBanner } from "@/components/build/BuildBanner";
import { ClipCard } from "@/components/explore/ClipCard";
import { ClipCarousel } from "@/components/explore/ClipCarousel";
import { CardGrid, ExplorationCard } from "@/components/explore/ExplorationCard";
import { QuickQuestions } from "@/components/explore/QuickQuestions";
import { ProgressiveRows } from "@/components/home/ProgressiveRows";
import { JsonLd } from "@/components/seo/JsonLd";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getCurrentUser } from "@/lib/auth/getUser";
import { getUserBookmarks } from "@/lib/bookmarks";
import { daysBetween, relativeAge } from "@/lib/dates";
import { CLIPS_MIN } from "@/lib/explore";
import {
  getBuilds,
  getClips,
  getCuration,
  getExplorations,
  getQuestions,
  getTopics,
  hrefs,
  showDrafts,
  toBuildData,
  toClipCard,
  toExplorationCard,
  toQuickQuestions,
  type ClipItem,
  type ExplorationEntry,
} from "@/lib/loaders";
import { explorationEngagement } from "@/lib/popularity";
import { organizationJsonLd, pageMetadata, SITE_DESCRIPTION, SITE_NAME, websiteJsonLd } from "@/lib/seo";
import { todayIso } from "@/lib/today";
import styles from "./page.module.css";

export const metadata: Metadata = {
  ...pageMetadata({ title: SITE_NAME, description: SITE_DESCRIPTION, path: "/" }),
  title: { absolute: SITE_NAME },
};

export const dynamic = "force-dynamic";

/** Cards per feed row (3 per row on desktop). */
const ROW = 3;
/** Most Popular is one row of the 4/3/2-column grid: up to 4 cards. */
const POPULAR = 4;
const NEW_DAYS = 7;
const MIN_QUESTIONS = 2;
/** Each Clips carousel takes the next this-many unused clips. */
const CLIPS_PER_CAROUSEL = 10;
/** A later carousel with fewer unused clips than this is skipped (no thin carousel). */
const CLIPS_LATER_MIN = 5;

/** The homepage, in a fixed order (CLAUDE.md, "Homepage"): hero; Quick
 *  questions + New this week; Most popular; the newest build; a row; Clips;
 *  two rows; the next build; then two rows / build / two rows / clips,
 *  repeating. Nothing appears twice; a skipped block leaves no gap. */
export default async function Home() {
  const today = todayIso();
  const [curation, topics, explorations, builds, clips, questions] = await Promise.all([
    getCuration(),
    getTopics(),
    getExplorations(),
    getBuilds(),
    getClips(),
    getQuestions(),
  ]);

  // Signed in, and which explorations the reader has saved (for the cards' save button).
  let signedIn = false;
  let savedIds = new Set<string>();
  try {
    const user = await getCurrentUser();
    signedIn = !!user;
    if (user) {
      const rows = await getUserBookmarks(user.id);
      savedIds = new Set(rows.filter((b) => b.contentType === "exploration").map((b) => b.contentId));
    }
  } catch (err) {
    console.warn("Homepage: saved explorations unavailable:", err instanceof Error ? err.message : err);
  }

  const card = (e: ExplorationEntry) => (
    <ExplorationCard
      key={e.meta.slug}
      data={toExplorationCard(e, topics, today)}
      headingLevel="h3"
      signedIn={signedIn}
      saved={savedIds.has(e.meta.id)}
    />
  );

  // ── Who goes where: each exploration appears once ──
  const used = new Set<string>();
  const take = <T extends ExplorationEntry>(e: T) => (used.add(e.meta.slug), e);
  const free = () => explorations.filter((e) => !used.has(e.meta.slug));

  const hero = curation.hero ? explorations.find((e) => e.meta.slug === curation.hero) : undefined;
  if (hero) take(hero);

  // 2. Quick questions + New this week (the newest exploration, if that recent).
  const quick = toQuickQuestions(questions, { explorations, builds });
  const showQuick = quick.length >= MIN_QUESTIONS;
  const newestFree = free()[0];
  const newThisWeek =
    showQuick && newestFree && daysBetween(newestFree.meta.published, today) <= NEW_DAYS ? take(newestFree) : null;

  // 3. Most popular: likes plus readers with progress; without that data, the
  //    newest. Shown only when there are enough to fill the row (4).
  const candidates = free();
  let popular: ExplorationEntry[] = [];
  if (candidates.length >= POPULAR) {
    const scores = await explorationEngagement(candidates.map((e) => e.meta.id));
    const engaged = scores ? candidates.filter((e) => (scores.get(e.meta.id) ?? 0) > 0) : [];
    popular =
      scores && engaged.length >= POPULAR
        ? engaged.sort((a, b) => (scores.get(b.meta.id) ?? 0) - (scores.get(a.meta.id) ?? 0)).slice(0, POPULAR)
        : candidates.slice(0, POPULAR);
    popular.forEach(take);
  }

  // Feed rows from what's left, newest first; leftovers join the last row.
  const rest = free();
  const rows: ExplorationEntry[][] = [];
  for (let i = 0; i + ROW <= rest.length; i += ROW) rows.push(rest.slice(i, i + ROW));
  const leftover = rest.slice(rows.length * ROW);
  if (leftover.length) {
    if (rows.length) rows[rows.length - 1].push(...leftover);
    else rows.push(leftover);
  }

  // Builds newest first; clips newest first in groups of 10 (a later group needs 5).
  const buildQueue = [...builds].sort((a, b) => b.meta.number - a.meta.number);
  const clipsMin = showDrafts() ? 1 : CLIPS_MIN;
  const videoClips = clips.filter((c) => (c.source === "log" ? true : c.media?.kind === "youtube" || c.media?.kind === "video"));
  const clipGroups: ClipItem[][] = [];
  if (videoClips.length >= clipsMin) {
    for (let i = 0; i < videoClips.length; i += CLIPS_PER_CAROUSEL) {
      const group = videoClips.slice(i, i + CLIPS_PER_CAROUSEL);
      if (i > 0 && group.length < CLIPS_LATER_MIN) break;
      clipGroups.push(group);
    }
  }

  // ── The sequence ──
  const items: ReactNode[] = [];
  const order: string[] = [];
  let r = 0;
  let b = 0;
  let c = 0;
  const addRows = (n: number) => {
    for (let k = 0; k < n && r < rows.length; k++, r++) {
      items.push(
        <div key={`row-${r}`} className={styles.wrap}>
          <CardGrid>{rows[r].map(card)}</CardGrid>
        </div>,
      );
      order.push(`row ${r + 1}`);
    }
  };
  const addBuild = () => {
    const entry = buildQueue[b];
    if (!entry) return;
    items.push(
      // The newest is #builds (where /builds redirects).
      <div key={`build-${entry.meta.slug}`} id={b === 0 ? "builds" : `build-${entry.meta.slug}`} className={styles.build}>
        <BuildBanner build={toBuildData(entry, { explorations, topics })} />
      </div>,
    );
    order.push(`Build ${String(entry.meta.number).padStart(2, "0")}`);
    b++;
  };
  const addClips = () => {
    const group = clipGroups[c];
    if (!group) return;
    const id = c === 0 ? "clips" : `clips-${c + 1}`;
    items.push(
      <section key={id} className={styles.wrap} aria-labelledby={id}>
        <SectionHeading level="display" id={id} label="Clips" />
        <ClipCarousel label={c === 0 ? "Clips" : `Clips, set ${c + 1}`}>
          {group.map((clip) => (
            <ClipCard key={clip.key} data={toClipCard(clip)} />
          ))}
        </ClipCarousel>
      </section>,
    );
    order.push(`Clips ${c + 1} (${group.length})`);
    c++;
  };

  addBuild(); // 4. the newest build
  addRows(1); // 5.
  addClips(); // 6.
  addRows(2); // 7.
  addBuild(); // 8.
  // 9. two rows, the next build, two rows, the next clips; until everything is in.
  while (r < rows.length) {
    addRows(2);
    addBuild();
    addRows(2);
    addClips();
  }
  // Builds outlast the rows: they still appear, at the end. (Clips don't.)
  while (b < buildQueue.length) addBuild();

  if (showDrafts()) console.info(`Homepage order (${today}): ${order.join(" → ")}`);

  const heroContent = hero
    ? {
        type: "series" as const,
        title: hero.meta.title,
        description: hero.meta.description ?? hero.meta.teaser,
        thumbnail: hero.meta.hero ?? hero.meta.thumbnail ?? "",
        thumbnailAlt: (hero.meta.hero ? hero.meta.heroAlt : hero.meta.thumbnailAlt) ?? undefined,
        thumbnailTone: "dark" as const,
        href: hrefs.exploration(hero.meta.slug),
        heroPriority: 0,
        metadataLabel: "",
      }
    : null;

  // Every block, in order; skipped ones simply aren't here, so no gaps.
  const blocks: ReactNode[] = [];
  if (showQuick) {
    blocks.push(
      <section key="quick" className={`${styles.wrap} ${newThisWeek ? styles.duo : ""}`}>
        <div>
          <SectionHeading level="display" id="quick-questions" label="Quick questions" subtitle="Tap one. The answer is somewhere on the site." />
          <QuickQuestions items={quick} />
        </div>
        {newThisWeek && (
          <div>
            <SectionHeading level="display" id="new-this-week" label="New this week" subtitle={`Published ${relativeAge(newThisWeek.meta.published, today).toLowerCase()}`} />
            <ExplorationCard data={toExplorationCard(newThisWeek, topics, today)} variant="feature" signedIn={signedIn} saved={savedIds.has(newThisWeek.meta.id)} />
          </div>
        )}
      </section>,
    );
  }
  if (popular.length) {
    blocks.push(
      <section key="popular" className={styles.wrap} aria-labelledby="most-popular">
        <SectionHeading level="display" id="most-popular" label="Most popular" subtitle="The explorations people read the most" />
        <CardGrid popular>{popular.map(card)}</CardGrid>
      </section>,
    );
  }

  return (
    <>
      <JsonLd data={[websiteJsonLd(), organizationJsonLd(true)]} />
      <div className={styles.page}>
        {heroContent && (
          <div className={styles.wrap}>
            <HeroSection content={heroContent} ctaLabel="Read the story" />
          </div>
        )}
        {(blocks.length > 0 || items.length > 0) && (
          <div id="feed" className={styles.feed}>
            {blocks}
            <ProgressiveRows initial={6} step={4}>
              {items}
            </ProgressiveRows>
          </div>
        )}
      </div>
    </>
  );
}
