import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import "@/components/mdx/katex";
import { storyMdxOptions } from "@/components/mdx/mdxOptions";
import { MotifArt } from "@/components/explore/MotifArt";
import { TrailCounts } from "@/components/explore/TrailCounts";
import { StoryReader, ViewToggle } from "@/components/explore/story/StoryReader";
import { TrailList } from "@/components/explore/story/TrailList";
import { TrailRail, type RailStep } from "@/components/explore/story/TrailRail";
import { WhereThisLeads } from "@/components/explore/story/WhereThisLeads";
import { storyMdxComponents, stepsInStory } from "@/components/explore/story/storyComponents";
import tones from "@/components/explore/tones.module.css";
import { JsonLd } from "@/components/seo/JsonLd";
import { getEngagement } from "@/lib/engagement";
import { getBuilds, getExploration, getExplorations, getTopics, hrefs, topicLabel } from "@/lib/loaders";
import { ExplorePane } from "@/components/panel/ExplorePane";
import { relativeAge } from "@/lib/dates";
import { todayIso } from "@/lib/today";
import { articleJsonLd, breadcrumbJsonLd, keywordList, pageMetadata } from "@/lib/seo";
import type { OpenThreadStep, Trail } from "@/lib/trail";
import styles from "./page.module.css";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ view?: string; resume?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const e = await getExploration(slug);
  if (!e) notFound();
  const { meta } = e;
  return pageMetadata({
    title: meta.seoTitle ?? meta.title,
    description: meta.description ?? meta.teaser,
    path: `/explore/${slug}`,
    type: "article",
    publishedTime: new Date(meta.published),
    modifiedTime: new Date(meta.updated ?? meta.published),
    tags: meta.keywords,
    noindex: meta.draft,
  });
}

function railLabel(trail: Trail, n: number): string {
  const s = trail.steps.find((x) => x.n === n)!;
  if (s.kind === "source" || s.kind === "deadEnd") return trail.resources.find((r) => r.key === s.resource)?.title ?? s.resource;
  if (s.kind === "experiment") return s.title;
  return s.text;
}

export default async function ExplorationPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { view: viewParam, resume } = await searchParams;
  const exploration = await getExploration(slug);
  if (!exploration) notFound();
  const { meta, trail, source } = exploration;

  const [topics, all, builds] = await Promise.all([getTopics(), getExplorations(), getBuilds()]);
  const titles = Object.fromEntries(all.map((e) => [e.meta.slug, e.meta.title]));
  const topic = topicLabel(topics, meta.topic);
  const view = trail && viewParam === "trail" ? "trail" : "story";
  const path = `/explore/${slug}`;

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
    .sort((a, b) => Number(b.meta.topic === meta.topic) - Number(a.meta.topic === meta.topic))
    .slice(0, 5);
  const feeds = builds.filter((b) => b.meta.explorations.includes(slug));
  const sidebar = (
    <ExplorePane
      builds={feeds.map((b) => ({
        key: b.meta.slug,
        href: hrefs.build(b.meta.slug),
        title: b.meta.title,
        meta: `Build ${String(b.meta.number).padStart(2, "0")} · ${topicLabel(topics, b.meta.topic)} · ${b.meta.status[0].toUpperCase()}${b.meta.status.slice(1)}`,
        thumbnail: b.meta.thumbnail,
        motif: b.meta.motif,
        tone: b.meta.tone,
        draft: b.meta.draft,
      }))}
      explorations={related.map((e) => ({
        key: e.meta.slug,
        href: hrefs.exploration(e.meta.slug),
        title: e.meta.title,
        meta: `${topicLabel(topics, e.meta.topic)} · ${e.meta.minutes} min · ${relativeAge(e.meta.published, today)}`,
        thumbnail: e.meta.thumbnail,
        motif: e.meta.motif,
        tone: e.meta.tone,
        draft: e.meta.draft,
      }))}
    />
  );

  const openThreads = (trail?.steps.filter((s) => s.kind === "openThread") ?? []) as OpenThreadStep[];
  const railSteps: RailStep[] = trail ? trail.steps.map((s) => ({ n: s.n, kind: s.kind, label: railLabel(trail, s.n) })) : [];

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
        kicker={`${topic} · ${meta.minutes} min`}
        draft={meta.draft}
        published={meta.published}
        thumbnail={meta.thumbnail}
        thumbnailAlt={meta.thumbnailAlt}
        cover={
          <div className={`${styles.cover} ${tones[meta.tone]}`}>
            <MotifArt motif={meta.motif} />
          </div>
        }
        meta={
          trail ? (
            <div className={styles.metaRow}>
              <TrailCounts summary={trail.summary} variant="header" />
              <ViewToggle slug={slug} view={view} />
            </div>
          ) : null
        }
        rail={view === "story" && trail ? <TrailRail steps={railSteps} inStory={stepsInStory(source)} slug={slug} /> : null}
        after={view === "story" ? <WhereThisLeads threads={openThreads} explorationTitles={titles} /> : null}
        sidebar={sidebar}
        exploreItems={feeds.length + related.length}
        engagement={engagement}
        showToc={view === "story" && !trail}
      >
        {view === "trail" && trail ? (
          <TrailList slug={slug} trail={trail} explorationTitles={titles} />
        ) : (
          <MDXRemote source={source} components={storyMdxComponents(slug, trail, titles)} options={storyMdxOptions} />
        )}
      </StoryReader>
    </>
  );
}
