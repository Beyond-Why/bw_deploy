import type { Metadata } from "next";
import type { ReactNode } from "react";
import { HeroSection } from "@/components/HeroSection";
import { BuildBanner } from "@/components/build/BuildBanner";
import { ClipCard, ClipRow } from "@/components/explore/ClipCard";
import { CardGrid, ExplorationCard } from "@/components/explore/ExplorationCard";
import { QuickQuestions } from "@/components/explore/QuickQuestions";
import { NowStrip, type NowTile } from "@/components/home/NowStrip";
import { ProgressiveRows } from "@/components/home/ProgressiveRows";
import { JsonLd } from "@/components/seo/JsonLd";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getCurrentUser } from "@/lib/auth/getUser";
import { getUserBookmarks } from "@/lib/bookmarks";
import { nextMilestone } from "@/lib/build";
import { daysBetween, relativeAge } from "@/lib/dates";
import { CLIPS_MIN, trailStepHref } from "@/lib/explore";
import {
  getBuilds,
  getClips,
  getCuration,
  getExplorations,
  getOpenThreads,
  getQuestions,
  getTopics,
  hrefs,
  showDrafts,
  toBuildData,
  toClipCard,
  toExplorationCard,
  toQuickQuestions,
  type ExplorationEntry,
} from "@/lib/loaders";
import { explorationEngagement } from "@/lib/popularity";
import { seededRandom } from "@/lib/seededRandom";
import { organizationJsonLd, pageMetadata, SITE_DESCRIPTION, SITE_NAME, websiteJsonLd } from "@/lib/seo";
import { todayIso } from "@/lib/today";
import styles from "./page.module.css";

export const metadata: Metadata = {
  ...pageMetadata({ title: SITE_NAME, description: SITE_DESCRIPTION, path: "/" }),
  title: { absolute: SITE_NAME },
};

export const dynamic = "force-dynamic";

const ROW = 3;
const NEW_DAYS = 7;
const MIN_QUESTIONS = 2;

/** The homepage: the hero; the right-now strip and Most Popular; then one
 *  feed of card rows with special items (builds, Quick questions + New this
 *  week, Clips, the curated robots row) slotted between them. Nothing
 *  repeats anywhere on the page. */
export default async function Home() {
  const today = todayIso();
  const [curation, topics, explorations, builds, clips, questions, threads] = await Promise.all([
    getCuration(),
    getTopics(),
    getExplorations(),
    getBuilds(),
    getClips(),
    getQuestions(),
    getOpenThreads(),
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

  // ── Who goes where (each exploration appears once) ──
  const bySlug = new Map(explorations.map((e) => [e.meta.slug, e]));
  const used = new Set<string>();
  const take = (list: ExplorationEntry[]) => {
    for (const e of list) used.add(e.meta.slug);
    return list;
  };
  const free = () => explorations.filter((e) => !used.has(e.meta.slug));

  const hero = curation.hero ? bySlug.get(curation.hero) : undefined;
  if (hero) take([hero]);

  // The hand-picked robots row: exactly its slugs, only if 3 are published.
  const robotPicks = curation.robots.map((s) => bySlug.get(s)).filter((e): e is ExplorationEntry => !!e && !used.has(e.meta.slug));
  const robots = robotPicks.length >= ROW ? take(robotPicks.slice(0, ROW)) : [];

  // New this week (beside Quick questions): the newest exploration, if it's
  // that recent. It picks before Most Popular, whose fallback is "newest".
  const quick = toQuickQuestions(questions, { explorations, builds });
  const showQuick = quick.length >= MIN_QUESTIONS;
  const newestFree = free()[0];
  const newThisWeek = showQuick && newestFree && daysBetween(newestFree.meta.published, today) <= NEW_DAYS ? take([newestFree])[0] : null;

  // Most Popular: one row of 3, by likes plus readers with progress; without
  // that data, the curated fallback, else the newest. Hides under 3.
  const candidates = free();
  let popular: ExplorationEntry[] = [];
  if (candidates.length >= ROW) {
    const scores = await explorationEngagement(candidates.map((e) => e.meta.id));
    const engaged = scores ? candidates.filter((e) => (scores.get(e.meta.id) ?? 0) > 0) : [];
    if (scores && engaged.length >= ROW) {
      popular = engaged.sort((a, b) => (scores.get(b.meta.id) ?? 0) - (scores.get(a.meta.id) ?? 0)).slice(0, ROW);
    } else {
      const curated = curation.mostPopular.map((s) => bySlug.get(s)).filter((e): e is ExplorationEntry => !!e && !used.has(e.meta.slug));
      popular = (curated.length >= ROW ? curated : candidates).slice(0, ROW);
    }
  }
  take(popular);

  // Card rows from what's left, newest first; leftovers join the last row.
  const rest = free();
  const rows: ExplorationEntry[][] = [];
  for (let i = 0; i + ROW <= rest.length; i += ROW) rows.push(rest.slice(i, i + ROW));
  const leftover = rest.slice(rows.length * ROW);
  if (leftover.length) {
    if (rows.length) rows[rows.length - 1].push(...leftover);
    else rows.push(leftover);
  }

  // ── Special items ──
  const buildEntries = [...builds].sort((a, b) => b.meta.number - a.meta.number);
  const banner = (b: (typeof builds)[number], first: boolean) => (
    // The newest is #builds (where /builds redirects).
    <div key={`build-${b.meta.slug}`} id={first ? "builds" : `build-${b.meta.slug}`} className={styles.build}>
      <BuildBanner build={toBuildData(b, { explorations, topics })} />
    </div>
  );

  const quickNode = showQuick ? (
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
    </section>
  ) : null;

  // Clips: 10 in production; 1 where drafts show (dev, previews) so it can be reviewed.
  const clipsMin = showDrafts() ? 1 : CLIPS_MIN;
  const videoClips = clips.filter((c) => (c.source === "log" ? true : c.media?.kind === "youtube" || c.media?.kind === "video"));
  const clipsNode =
    videoClips.length >= clipsMin ? (
      <section key="clips" className={styles.wrap} aria-labelledby="clips">
        <SectionHeading level="display" id="clips" label="Clips" />
        <ClipRow>
          {videoClips.slice(0, 10).map((c) => (
            <ClipCard key={c.key} data={toClipCard(c)} />
          ))}
        </ClipRow>
      </section>
    ) : null;

  const robotsNode = robots.length ? (
    <section key="robots" className={styles.wrap} aria-labelledby="robots">
      <SectionHeading level="display" id="robots" label="Robots, and the ideas behind them" subtitle="From sensors to swarms" />
      <CardGrid>{robots.map(card)}</CardGrid>
    </section>
  ) : null;

  // ── The feed ──
  // The first row; the newest build right after it; then each other special
  // item after a gap of 2 or 3 rows (seeded by today's date, Asia/Kolkata):
  // never two specials in a row, never last.
  const rowNode = (row: ExplorationEntry[], i: number) => (
    <div key={`row-${i}`} className={styles.wrap}>
      <CardGrid>{row.map(card)}</CardGrid>
    </div>
  );
  const specials: { name: string; node: ReactNode }[] = [
    ...(quickNode ? [{ name: "Quick questions + New this week", node: quickNode }] : []),
    ...(clipsNode ? [{ name: "Clips", node: clipsNode }] : []),
    ...(robotsNode ? [{ name: "Robots row", node: robotsNode }] : []),
    ...buildEntries.slice(1).map((b) => ({ name: `Build ${b.meta.number}`, node: banner(b, false) })),
  ];
  const random = seededRandom(`home-${today}`);
  const feed: ReactNode[] = [];
  const order: string[] = [];
  let r = 0;
  const pushRow = () => {
    feed.push(rowNode(rows[r], r));
    order.push(`row ${r + 1}`);
    r += 1;
  };
  if (rows.length) pushRow();
  if (buildEntries[0]) {
    feed.push(banner(buildEntries[0], true));
    order.push(`Build ${buildEntries[0].meta.number}`);
  }
  for (const special of specials) {
    const gap = random() < 0.5 ? 2 : 3;
    // A special needs a row after it, so it's never last.
    if (r + gap >= rows.length) break;
    for (let g = 0; g < gap; g++) pushRow();
    feed.push(special.node);
    order.push(special.name);
  }
  while (r < rows.length) pushRow();
  if (process.env.NODE_ENV !== "production" || showDrafts()) {
    const skipped = specials.filter((s) => !order.includes(s.name)).map((s) => s.name);
    console.info(`Homepage feed (${today}): ${order.join(" → ")}${skipped.length ? ` · not enough rows for: ${skipped.join(", ")}` : ""}`);
  }

  // ── The right-now strip ──
  const tiles: NowTile[] = [];
  const newestBuild = buildEntries[0] ? toBuildData(buildEntries[0], { explorations, topics }) : null;
  const latestLog = newestBuild?.logs[0];
  if (newestBuild && latestLog) {
    tiles.push({ kind: "build", build: newestBuild.number, title: latestLog.title, href: latestLog.href ?? hrefs.build(newestBuild.slug), date: latestLog.date });
  }
  const next = newestBuild ? nextMilestone(newestBuild.milestones) : undefined;
  if (newestBuild && next) tiles.push({ kind: "milestone", title: next.title, href: hrefs.build(newestBuild.slug), target: next.date });
  if (explorations[0]) {
    tiles.push({ kind: "exploration", title: explorations[0].meta.title, href: hrefs.exploration(explorations[0].meta.slug), date: explorations[0].meta.published });
  }
  const open = threads.filter((t) => !t.next);
  if (open.length) {
    tiles.push({
      kind: "open",
      questions: open.length,
      explorations: new Set(open.map((t) => t.exploration.slug)).size,
      href: trailStepHref(open[0].exploration.slug, open[0].n),
    });
  }

  const heroContent = hero
    ? {
        type: "series" as const,
        title: hero.meta.title,
        description: hero.meta.description ?? hero.meta.teaser,
        thumbnail: hero.meta.thumbnail ?? "",
        thumbnailAlt: hero.meta.thumbnailAlt ?? undefined,
        thumbnailTone: "dark" as const,
        href: hrefs.exploration(hero.meta.slug),
        heroPriority: 0,
        metadataLabel: "",
      }
    : null;

  const showBlock = tiles.length >= 3 || popular.length > 0;

  return (
    <>
      <JsonLd data={[websiteJsonLd(), organizationJsonLd(true)]} />
      <div className={styles.page}>
        {heroContent && (
          <div className={styles.wrap}>
            <HeroSection content={heroContent} ctaLabel="Read the story" />
          </div>
        )}
        {showBlock && (
          <div className={`${styles.wrap} ${styles.block}`}>
            <NowStrip tiles={tiles} today={today} />
            {popular.length > 0 && (
              <section aria-labelledby="most-popular">
                <SectionHeading level="display" id="most-popular" label="Most popular" subtitle="The explorations people read the most" />
                <CardGrid>{popular.map(card)}</CardGrid>
              </section>
            )}
          </div>
        )}
        {feed.length > 0 && (
          <div id="feed" className={`${styles.feed} ${showBlock ? styles.afterBlock : ""}`}>
            <ProgressiveRows>{feed}</ProgressiveRows>
          </div>
        )}
      </div>
    </>
  );
}
