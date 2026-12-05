import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import "@/components/mdx/katex";
import { storyMdxOptions } from "@/components/mdx/mdxOptions";
import { BuildDiscussion } from "@/components/build/BuildEngagement";
import { ExplorationCard } from "@/components/explore/ExplorationCard";
import { MotifArt } from "@/components/explore/MotifArt";
import { StoryReader } from "@/components/explore/story/StoryReader";
import { stepsInStory, storyMdxComponents } from "@/components/explore/story/storyComponents";
import tones from "@/components/explore/tones.module.css";
import { ExplorePane } from "@/components/panel/ExplorePane";
import { JsonLd } from "@/components/seo/JsonLd";
import { getCurrentUser } from "@/lib/auth/getUser";
import { getUserBookmarks } from "@/lib/bookmarks";
import { relativeAge } from "@/lib/dates";
import { getEngagement } from "@/lib/engagement";
import { getBuilds, getExploration, getExplorations, getTopics, hrefs, resourceId, toExplorationCard, topicLabel } from "@/lib/loaders";
import { articleJsonLd, breadcrumbJsonLd, keywordList, pageMetadata } from "@/lib/seo";
import { todayIso } from "@/lib/today";
import styles from "./ExplorationPage.module.css";

export async function explorationMetadata(slug: string): Promise<Metadata> {
  const e = await getExploration(slug);
  if (!e) notFound();
  const { meta } = e;
  return pageMetadata({
    title: meta.seoTitle ?? meta.title,
    description: meta.description ?? meta.teaser,
    path: `/${slug}`,
    type: "article",
    publishedTime: new Date(meta.published),
    modifiedTime: new Date(meta.updated ?? meta.published),
    tags: meta.keywords,
    noindex: meta.draft,
  });
}

/** Which explorations the reader has saved (for the cards' save button). */
async function savedExplorations(): Promise<{ signedIn: boolean; saved: Set<string> }> {
  try {
    const user = await getCurrentUser();
    if (!user) return { signedIn: false, saved: new Set() };
    const rows = await getUserBookmarks(user.id);
    return { signedIn: true, saved: new Set(rows.filter((b) => b.contentType === "exploration").map((b) => b.contentId)) };
  } catch {
    return { signedIn: false, saved: new Set() };
  }
}

/** An exploration at /<slug>. Its research trail opens as a canvas over
 *  the page (#trail, #trail-step-N); the old ?view=trail redirects there. */
export async function ExplorationPage({ slug, resume }: { slug: string; resume?: string }) {
  const exploration = await getExploration(slug);
  if (!exploration) notFound();
  const { meta, trail, source } = exploration;

  const [topics, all, builds, reader] = await Promise.all([getTopics(), getExplorations(), getBuilds(), savedExplorations()]);
  const topic = topicLabel(topics, meta.topic);
  const path = `/${slug}`;

  const engagement = await getEngagement({
    contentId: meta.id,
    contentType: "exploration",
    slug,
    title: meta.title,
    url: path,
    thumbnail: meta.thumbnail,
    topic,
    resume: resume === "true",
  });

  const today = todayIso();
  // Same topic first, then newest (the loader's order); never this page.
  const related = all
    .filter((e) => e.meta.slug !== slug)
    .sort((a, b) => Number(b.meta.topic === meta.topic) - Number(a.meta.topic === meta.topic));
  const feeds = builds.filter((b) => b.meta.explorations.includes(slug));
  const sidebar = (
    <ExplorePane
      builds={feeds.map((b) => ({
        key: b.meta.slug,
        href: hrefs.build(b.meta.slug),
        title: b.meta.title,
        meta: [`Build ${String(b.meta.number).padStart(2, "0")} · ${topicLabel(topics, b.meta.topic)} · ${b.meta.status[0].toUpperCase()}${b.meta.status.slice(1)}`],
        thumbnail: b.meta.thumbnail,
        motif: b.meta.motif,
        tone: b.meta.tone,
        draft: b.meta.draft,
      }))}
      explorations={related.slice(0, 5).map((e) => ({
        key: e.meta.slug,
        href: hrefs.exploration(e.meta.slug),
        title: e.meta.title,
        meta: [topicLabel(topics, e.meta.topic), `${e.meta.minutes} min · ${relativeAge(e.meta.published, today)}`],
        thumbnail: e.meta.thumbnail,
        motif: e.meta.motif,
        tone: e.meta.tone,
        draft: e.meta.draft,
      }))}
    />
  );
  const keepExploring = related.slice(0, 3);

  // The band at the top: the hero image, else the thumbnail, else the motif art.
  const heroImage = meta.hero ? { src: meta.hero, alt: meta.heroAlt ?? meta.thumbnailAlt } : meta.thumbnail ? { src: meta.thumbnail, alt: meta.thumbnailAlt } : null;
  const hero = heroImage ? (
    <Image
      src={heroImage.src}
      alt={heroImage.alt ?? ""}
      fill
      priority
      sizes="100vw"
      className={styles.heroImage}
      style={meta.heroFocus ? { objectPosition: meta.heroFocus } : undefined}
    />
  ) : (
    <div className={`${styles.cover} ${tones[meta.tone]}`}>
      <MotifArt motif={meta.motif} />
    </div>
  );

  const end = (
    <>
      <BuildDiscussion engagement={engagement} noun="exploration" />
      {keepExploring.length > 0 && (
        <section className={styles.more} aria-labelledby="keep-exploring">
          <h2 id="keep-exploring" className={styles.moreHeading}>
            Keep exploring
          </h2>
          <div className={styles.moreGrid}>
            {keepExploring.map((e) => (
              <ExplorationCard
                key={e.meta.slug}
                data={toExplorationCard(e, topics, today)}
                headingLevel="h3"
                sizes="(min-width: 1500px) 280px, (min-width: 600px) 250px, 100vw"
                signedIn={reader.signedIn}
                saved={reader.saved.has(e.meta.id)}
              />
            ))}
          </div>
        </section>
      )}
    </>
  );

  const structuredData = [
    articleJsonLd({
      headline: meta.title,
      description: meta.description ?? meta.teaser,
      path,
      images: [`${path}/opengraph-image/card`, meta.thumbnail ?? undefined],
      datePublished: new Date(meta.published),
      dateModified: new Date(meta.updated ?? meta.published),
      keywords: keywordList(meta.keywords),
    }),
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: meta.title, path },
    ]),
  ];

  return (
    <>
      {!meta.draft && <JsonLd data={structuredData} />}
      <StoryReader
        title={meta.title}
        topic={topic}
        teaser={meta.teaser}
        draft={meta.draft}
        published={meta.published}
        minutes={meta.minutes}
        hero={hero}
        trail={
          trail
            ? {
                trail,
                slug,
                title: meta.title,
                anchors: stepsInStory(source),
                resourceHrefs: Object.fromEntries(trail.resources.map((r) => [r.key, `/resources/${resourceId(r.key)}`])),
                // Where an open thread went: only explorations that exist here.
                titles: Object.fromEntries(
                  trail.steps.flatMap((s) => {
                    const next = s.kind === "openThread" ? all.find((e) => e.meta.slug === s.next) : undefined;
                    return next ? [[next.meta.slug, next.meta.title]] : [];
                  }),
                ),
              }
            : null
        }
        sidebar={sidebar}
        exploreItems={feeds.length + Math.min(related.length, 5)}
        engagement={engagement}
        end={end}
      >
        <MDXRemote source={source} components={storyMdxComponents(slug, trail)} options={storyMdxOptions} />
      </StoryReader>
    </>
  );
}
