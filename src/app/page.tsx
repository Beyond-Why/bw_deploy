import type { Metadata } from "next";
import { HeroSection } from "@/components/HeroSection";
import { BuildBanner } from "@/components/build/BuildBanner";
import { ClipCard, ClipRow } from "@/components/explore/ClipCard";
import { CardGrid, ExplorationCard } from "@/components/explore/ExplorationCard";
import { QuickQuestions } from "@/components/explore/QuickQuestions";
import { SourceCard, SourceRow } from "@/components/explore/SourceCard";
import { TopicFilterProvider, TopicPills, TopicScope, TopicSection } from "@/components/explore/TopicFilter";
import { topicFromParam } from "@/components/explore/topics";
import { EdgeOfMap } from "@/components/home/EdgeOfMap";
import { NowStrip, type NowTile } from "@/components/home/NowStrip";
import { ProgressiveRows } from "@/components/home/ProgressiveRows";
import { JsonLd } from "@/components/seo/JsonLd";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getCurrentUser } from "@/lib/auth/getUser";
import { getUserBookmarks } from "@/lib/bookmarks";
import { nextMilestone } from "@/lib/build";
import { daysBetween } from "@/lib/dates";
import {
  getBuilds,
  getClips,
  getCuration,
  getExplorations,
  getOpenThreads,
  getQuestions,
  getResources,
  getTopics,
  hrefs,
  toBuildData,
  toClipCard,
  toExplorationCard,
  toOpenThread,
  toQuickQuestions,
  toSourceCard,
  topicLabel,
  type ExplorationEntry,
} from "@/lib/loaders";
import { explorationEngagement } from "@/lib/popularity";
import { CLIPS_MIN } from "@/lib/explore";
import { organizationJsonLd, pageMetadata, SITE_DESCRIPTION, SITE_NAME, websiteJsonLd } from "@/lib/seo";
import { todayIso } from "@/lib/today";
import styles from "./page.module.css";

export const metadata: Metadata = {
  ...pageMetadata({ title: SITE_NAME, description: SITE_DESCRIPTION, path: "/" }),
  title: { absolute: SITE_NAME },
};

export const dynamic = "force-dynamic";

/** Every section hides rather than render half-empty. */
const MIN = { popular: 4, row: 3, questions: 2, sources: 2 } as const;
const ROW = 3;
const NEW_DAYS = 7;
const ROW_HEADINGS = [
  "Start anywhere",
  "Worth the detour",
  "Questions that kept me up",
  "Follow one thread",
  "Small questions, long trails",
];

export default async function Home({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  const today = todayIso();
  const [curation, topics, explorations, builds, questions, resources, clips, threads] = await Promise.all([
    getCuration(),
    getTopics(),
    getExplorations(),
    getBuilds(),
    getQuestions(),
    getResources(),
    getClips(),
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

  const bySlug = new Map(explorations.map((e) => [e.meta.slug, e]));
  const used = new Set<string>();
  const take = (list: ExplorationEntry[]) => {
    for (const e of list) used.add(e.meta.slug);
    return list;
  };
  const card = (e: ExplorationEntry) => (
    <ExplorationCard key={e.meta.slug} data={toExplorationCard(e, topics, today)} signedIn={signedIn} saved={savedIds.has(e.meta.id)} />
  );
  // Feed cards follow the topic pills; Most Popular (above them) doesn't.
  const cardFor = (e: ExplorationEntry) => (
    <TopicScope key={e.meta.slug} topic={topicLabel(topics, e.meta.topic)} hasExperiment={(e.trail?.summary.experiments ?? 0) > 0}>
      {card(e)}
    </TopicScope>
  );

  // 1. Hero
  const heroEntry = curation.hero ? bySlug.get(curation.hero) : undefined;
  if (heroEntry) take([heroEntry]);

  // 3. Most Popular: likes plus readers with progress, else the curated list.
  const candidates = explorations.filter((e) => !used.has(e.meta.slug));
  const scores = await explorationEngagement(candidates.map((e) => e.meta.id));
  let popular: ExplorationEntry[] = [];
  if (scores) {
    const engaged = candidates.filter((e) => (scores.get(e.meta.id) ?? 0) > 0);
    if (engaged.length >= MIN.popular) {
      popular = engaged.sort((a, b) => (scores.get(b.meta.id) ?? 0) - (scores.get(a.meta.id) ?? 0)).slice(0, MIN.popular);
    }
  }
  if (popular.length === 0) {
    popular = curation.mostPopular
      .map((slug) => bySlug.get(slug))
      .filter((e): e is ExplorationEntry => !!e && !used.has(e.meta.slug))
      .slice(0, MIN.popular);
  }
  if (popular.length < MIN.popular) popular = [];
  take(popular);

  // 4. The newest published build.
  const newestBuild = [...builds].sort((a, b) => b.meta.number - a.meta.number)[0];
  const buildData = newestBuild ? toBuildData(newestBuild, { explorations, topics }) : null;

  // Feed: "New this week", then card rows from what's left, newest first.
  const pool = explorations.filter((e) => !used.has(e.meta.slug));
  const newest = pool[0] && daysBetween(pool[0].meta.published, today) <= NEW_DAYS ? pool[0] : null;
  const quick = toQuickQuestions(questions, { explorations, builds });
  const showQuick = quick.length >= MIN.questions;
  // "New this week" sits beside the questions, so it only takes a card when they show.
  if (newest && showQuick) take([newest]);
  const rest = explorations.filter((e) => !used.has(e.meta.slug));
  const cardRows: ExplorationEntry[][] = [];
  for (let i = 0; i + MIN.row <= rest.length; i += ROW) cardRows.push(rest.slice(i, i + ROW));
  // Leftovers (fewer than a row) join the last row, so every exploration appears.
  const leftover = rest.slice(cardRows.length * ROW);
  if (leftover.length && cardRows.length) cardRows[cardRows.length - 1].push(...leftover);
  cardRows.forEach(take);

  const videoClips = clips.filter((c) => (c.source === "log" ? true : c.media?.kind === "youtube" || c.media?.kind === "video"));
  const sources = resources.filter((r) => r.usages.length >= 2).slice(0, 4);
  const openThreads = threads.filter((t) => !t.next);

  const cardRowNodes = cardRows.map((row, i) => (
    <TopicSection
      key={`row-${i}`}
      items={row.map((e) => ({ topic: topicLabel(topics, e.meta.topic), hasExperiment: (e.trail?.summary.experiments ?? 0) > 0 }))}
    >
      <section className={styles.section} aria-labelledby={`row-${i}`}>
        <SectionHeading level="display" id={`row-${i}`} label={ROW_HEADINGS[i % ROW_HEADINGS.length]} />
        <CardGrid>{row.map((e) => cardFor(e))}</CardGrid>
      </section>
    </TopicSection>
  ));

  const quickNode = showQuick ? (
    <section key="quick" className={`${styles.section} ${newest ? styles.duo : ""}`}>
      <div>
        <SectionHeading level="display" id="quick-questions" label="Quick questions" subtitle="Tap one. The answer is somewhere on the site." />
        <QuickQuestions items={quick} />
      </div>
      {newest && (
        <div>
          <SectionHeading level="display" id="new-this-week" label="New this week" subtitle={`Published ${toExplorationCard(newest, topics, today).age.toLowerCase()}`} />
          <ExplorationCard data={toExplorationCard(newest, topics, today)} variant="feature" signedIn={signedIn} saved={savedIds.has(newest.meta.id)} />
        </div>
      )}
    </section>
  ) : null;

  const clipsNode =
    videoClips.length >= CLIPS_MIN ? (
      <section key="clips" className={styles.section} aria-labelledby="clips">
        <SectionHeading level="display" id="clips" label="Clips" subtitle="Experiments from the trails and clips from the build logs." />
        <ClipRow>
          {videoClips.slice(0, 10).map((c) => (
            <ClipCard key={c.key} data={toClipCard(c)} />
          ))}
        </ClipRow>
      </section>
    ) : null;

  const sourcesNode =
    sources.length >= MIN.sources ? (
      <section key="sources" className={styles.section} aria-labelledby="sources">
        <SectionHeading level="display" id="sources" label="Sources worth your time" subtitle="Each one turned up in more than one trail" />
        <SourceRow>
          {sources.map((r) => (
            <SourceCard key={r.id} data={toSourceCard(r)} />
          ))}
        </SourceRow>
      </section>
    ) : null;

  // Row order: a card row, the questions, a card row, clips, a card row, sources, the rest.
  const [r1, r2, r3, ...more] = cardRowNodes;
  const feed = [r1, quickNode, r2, clipsNode, r3, sourcesNode, ...more].filter(Boolean);

  // NowStrip tiles; each hides when stale, and the strip needs 3.
  const tiles: NowTile[] = [];
  const latestLog = buildData?.logs[0];
  if (buildData && latestLog) {
    tiles.push({ kind: "build", build: buildData.number, title: latestLog.title, href: latestLog.href ?? hrefs.build(buildData.slug), date: latestLog.date });
  }
  const next = buildData ? nextMilestone(buildData.milestones) : undefined;
  if (buildData && next) tiles.push({ kind: "milestone", title: next.title, href: hrefs.build(buildData.slug), target: next.date });
  const newestTrail = explorations.find((e) => e.trail);
  if (newestTrail) tiles.push({ kind: "trail", title: newestTrail.meta.title, href: hrefs.exploration(newestTrail.meta.slug), date: newestTrail.meta.published });
  if (openThreads.length > 0) tiles.push({ kind: "open", openQuestions: openThreads.length, href: "#edge" });
  const logClip = videoClips.find((c) => c.source === "log");
  // Skip the video tile when it's the same log the build tile already shows.
  if (logClip && logClip.source === "log" && logClip.log.slug !== latestLog?.slug) {
    tiles.push({ kind: "video", title: logClip.log.title, href: hrefs.log(logClip.build.slug, logClip.log.n), date: logClip.log.date });
  }

  const heroContent = heroEntry
    ? {
        type: "series" as const,
        title: heroEntry.meta.title,
        description: heroEntry.meta.description ?? heroEntry.meta.teaser,
        thumbnail: heroEntry.meta.thumbnail ?? "",
        thumbnailAlt: heroEntry.meta.thumbnailAlt ?? undefined,
        thumbnailTone: "dark" as const,
        href: hrefs.exploration(heroEntry.meta.slug),
        heroPriority: 0,
        metadataLabel: "",
      }
    : null;

  // Topics with at least one exploration, for the pills; ?topic= is applied on the server.
  const topicLabels = topics.filter((t) => explorations.some((e) => e.meta.topic === t.slug)).map((t) => t.label);

  return (
    <TopicFilterProvider topics={topicLabels} initial={topicFromParam(topic, topicLabels)}>
      <JsonLd data={[websiteJsonLd(), organizationJsonLd(true)]} />
      <div className={styles.page}>
        <div className={styles.wrap}>
          {heroContent && <HeroSection content={heroContent} ctaLabel="Read the story" />}
          <div className={styles.now}>
            <NowStrip tiles={tiles} today={today} />
          </div>
          {popular.length > 0 && (
            <section className={styles.section} aria-labelledby="most-popular">
              <SectionHeading level="display" id="most-popular" label="Most popular" subtitle="The trails people walk the most" />
              <CardGrid four>{popular.map((e) => card(e))}</CardGrid>
            </section>
          )}
        </div>

        {buildData && (
          <div id="builds" className={styles.builds}>
            <BuildBanner build={buildData} />
          </div>
        )}

        <div id="feed" className={styles.wrap}>
          {feed.length > 0 && <TopicPills />}
          <ProgressiveRows>{feed}</ProgressiveRows>
          {openThreads.length > 0 && <EdgeOfMap threads={openThreads.map(toOpenThread)} />}
        </div>
      </div>
    </TopicFilterProvider>
  );
}
