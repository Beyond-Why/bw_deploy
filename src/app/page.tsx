import type { Metadata } from "next";
import type { ReactNode } from "react";
import { HeroSection } from "@/components/HeroSection";
import { BuildBanner } from "@/components/build/BuildBanner";
import { ClipCard, ClipRow } from "@/components/explore/ClipCard";
import { CardGrid, ExplorationCard } from "@/components/explore/ExplorationCard";
import { ProgressiveRows } from "@/components/home/ProgressiveRows";
import { JsonLd } from "@/components/seo/JsonLd";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getCurrentUser } from "@/lib/auth/getUser";
import { getUserBookmarks } from "@/lib/bookmarks";
import { CLIPS_MIN } from "@/lib/explore";
import {
  getBuilds,
  getClips,
  getCuration,
  getExplorations,
  getTopics,
  hrefs,
  toBuildData,
  toClipCard,
  toExplorationCard,
  type ExplorationEntry,
} from "@/lib/loaders";
import { organizationJsonLd, pageMetadata, SITE_DESCRIPTION, SITE_NAME, websiteJsonLd } from "@/lib/seo";
import { todayIso } from "@/lib/today";
import styles from "./page.module.css";

export const metadata: Metadata = {
  ...pageMetadata({ title: SITE_NAME, description: SITE_DESCRIPTION, path: "/" }),
  title: { absolute: SITE_NAME },
};

export const dynamic = "force-dynamic";

const ROW = 3;
/** Clips go after this many card rows. */
const CLIPS_AFTER_ROW = 2;

/** The homepage: the hero, then one feed of card rows with the builds and
 *  (once there are enough) the Clips carousel slotted between them. Nothing
 *  repeats; rows appear as you scroll until everything has shown. */
export default async function Home() {
  const today = todayIso();
  const [curation, topics, explorations, builds, clips] = await Promise.all([
    getCuration(),
    getTopics(),
    getExplorations(),
    getBuilds(),
    getClips(),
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

  const heroEntry = curation.hero ? explorations.find((e) => e.meta.slug === curation.hero) : undefined;

  // Card rows: everything but the hero, newest first. Leftovers join the last row.
  const rest = explorations.filter((e) => e !== heroEntry);
  const rows: ExplorationEntry[][] = [];
  for (let i = 0; i + ROW <= rest.length; i += ROW) rows.push(rest.slice(i, i + ROW));
  const leftover = rest.slice(rows.length * ROW);
  if (leftover.length) {
    if (rows.length) rows[rows.length - 1].push(...leftover);
    else rows.push(leftover);
  }

  const rowNode = (row: ExplorationEntry[], i: number) => (
    <div key={`row-${i}`} className={styles.wrap}>
      <CardGrid>
        {row.map((e) => (
        <ExplorationCard
          key={e.meta.slug}
          data={toExplorationCard(e, topics, today)}
          headingLevel="h2"
          signedIn={signedIn}
          saved={savedIds.has(e.meta.id)}
          />
        ))}
      </CardGrid>
    </div>
  );

  // Builds, newest first: one after each card row, starting after the first.
  const banners = [...builds]
    .sort((a, b) => b.meta.number - a.meta.number)
    .map((b, i) => (
      // The newest is #builds (where /builds redirects).
      <div key={`build-${b.meta.slug}`} id={i === 0 ? "builds" : `build-${b.meta.slug}`} className={styles.build}>
        <BuildBanner build={toBuildData(b, { explorations, topics })} />
      </div>
    ));

  const videoClips = clips.filter((c) => (c.source === "log" ? true : c.media?.kind === "youtube" || c.media?.kind === "video"));
  const clipsNode =
    videoClips.length >= CLIPS_MIN ? (
      <section key="clips" className={styles.wrap} aria-labelledby="clips">
        <SectionHeading level="display" id="clips" label="Clips" />
        <ClipRow>
          {videoClips.slice(0, 10).map((c) => (
            <ClipCard key={c.key} data={toClipCard(c)} />
          ))}
        </ClipRow>
      </section>
    ) : null;

  const feed: ReactNode[] = [];
  rows.forEach((row, i) => {
    feed.push(rowNode(row, i));
    if (banners[i]) feed.push(banners[i]);
    if (i + 1 === CLIPS_AFTER_ROW && clipsNode) feed.push(clipsNode);
  });
  // Builds or clips that had no row to follow still appear, at the end.
  feed.push(...banners.slice(rows.length));
  if (clipsNode && rows.length < CLIPS_AFTER_ROW) feed.push(clipsNode);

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

  return (
    <>
      <JsonLd data={[websiteJsonLd(), organizationJsonLd(true)]} />
      <div className={styles.page}>
        {heroContent && (
          <div className={styles.wrap}>
            <HeroSection content={heroContent} ctaLabel="Read the story" />
          </div>
        )}
        {feed.length > 0 && (
          <div id="feed" className={styles.feed}>
            <ProgressiveRows>{feed}</ProgressiveRows>
          </div>
        )}
      </div>
    </>
  );
}
