import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import "@/components/mdx/katex";
import { mdxComponents } from "@/components/mdx/MDXComponents";
import { mdxOptions } from "@/components/mdx/mdxOptions";
import { BuildActions, BuildDiscussion } from "@/components/build/BuildEngagement";
import { Countdown } from "@/components/build/Countdown";
import { ExpectedHappened } from "@/components/build/ExpectedHappened";
import { Timeline, buildTimeline } from "@/components/build/Timeline";
import { CardGrid, ExplorationCard } from "@/components/explore/ExplorationCard";
import { Icon } from "@/components/icons/Icon";
import { StatusPill } from "@/components/library/StatusPill";
import { DraftPill } from "@/components/ui/DraftPill";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildNumber, nextMilestone } from "@/lib/build";
import { formatDayMonth, formatLongDate } from "@/lib/dates";
import { getEngagement } from "@/lib/engagement";
import { getBuild, getBuilds, getExplorations, getTopics, toBuildData, toExplorationCard, topicLabel } from "@/lib/loaders";
import { todayIso } from "@/lib/today";
import { breadcrumbJsonLd, creativeWorkJsonLd, pageMetadata } from "@/lib/seo";
import styles from "./page.module.css";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ resume?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const b = await getBuild(slug);
  if (!b) notFound();
  return pageMetadata({
    title: `Build ${buildNumber(b.meta.number)}: ${b.meta.title}`,
    description: b.meta.description,
    path: `/builds/${slug}`,
    noindex: b.meta.draft,
  });
}

export default async function BuildPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { resume } = await searchParams;
  const build = await getBuild(slug);
  if (!build) notFound();
  const { meta, logs } = build;

  const [topics, explorations, entries] = await Promise.all([getTopics(), getExplorations(), getBuilds()]);
  const entry = entries.find((b) => b.meta.slug === slug)!;
  const data = toBuildData(entry, { explorations, topics });
  const topic = topicLabel(topics, meta.topic);
  const next = nextMilestone(data.milestones);
  const num = buildNumber(meta.number);
  const path = `/builds/${slug}`;

  const engagement = await getEngagement({
    contentId: meta.id,
    contentType: "build",
    slug,
    title: `Build ${num}: ${meta.title}`,
    url: path,
    thumbnail: meta.thumbnail,
    topic,
    resume: resume === "true",
  });

  // Newest first: logs (with their full MDX) and the milestones reached, one rail.
  const rows = [
    ...logs.map((l) => ({ kind: "log" as const, date: l.meta.date, log: l })),
    ...meta.milestones.filter((m) => m.done).map((m) => ({ kind: "milestone" as const, date: m.date, milestone: m })),
  ].sort((a, b) => b.date.localeCompare(a.date) || (a.kind === b.kind ? 0 : a.kind === "log" ? -1 : 1));

  const behind = explorations.filter((e) => meta.explorations.includes(e.meta.slug));

  const structuredData = [
    creativeWorkJsonLd({
      name: `Build ${num}: ${meta.title}`,
      description: meta.description,
      path,
      images: [`${path}/opengraph-image/card`, meta.thumbnail ?? undefined],
      dateCreated: new Date(meta.started),
      dateModified: logs[0] ? new Date(logs[0].meta.date) : undefined,
      about: behind.map((e) => ({ name: e.meta.title, path: `/explore/${e.meta.slug}` })),
    }),
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Builds", path: "/#builds" },
      { name: meta.title, path },
    ]),
  ];

  return (
    <div className={styles.page}>
      {!meta.draft && <JsonLd data={structuredData} />}
      <header className={styles.header}>
        <div className={styles.headText}>
          <span className={styles.number} aria-hidden="true">
            {num}
          </span>
          <div className={styles.kickerRow}>
            <span className={styles.kicker}>Build · {topic}</span>
            <StatusPill status={data.status} kind="build" />
            {meta.draft && <DraftPill />}
          </div>
          <h1 className={styles.title}>
            <span className="visually-hidden">Build {num}: </span>
            {meta.title}
          </h1>
          <p className={styles.description}>{meta.description}</p>
          <BuildActions engagement={engagement} title={`Build ${num}: ${meta.title}`} />
        </div>
        {next && (
          <div className={styles.count}>
            <Countdown target={next.date} />
            <div className={styles.countText}>
              <span className={styles.label}>To the next milestone</span>
              <span className={styles.countName}>{next.title}</span>
              <span className={styles.countDate}>Target {formatDayMonth(next.date)}</span>
            </div>
          </div>
        )}
      </header>

      <div className={styles.across}>
        <Timeline entries={buildTimeline(data.milestones, data.logs)} direction="across" />
      </div>

      {build.source.trim() && (
        <div className={styles.overview}>
          <MDXRemote source={build.source} components={mdxComponents} options={mdxOptions} />
        </div>
      )}

      <section className={styles.section} aria-labelledby="logs-heading">
        <h2 id="logs-heading" className={styles.h2}>
          Build log
        </h2>
        {rows.length === 0 && <p className={styles.muted}>No logs yet.</p>}
        <ol className={styles.logs}>
          {rows.map((r) =>
            r.kind === "milestone" ? (
              <li key={`m-${r.date}-${r.milestone.title}`} className={`${styles.row} ${styles.ms}`}>
                <span className={styles.date}>{formatDayMonth(r.date)}</span>
                <span className={styles.rail}>
                  <Icon name="mark-star" size={20} className={styles.star} />
                </span>
                <div className={styles.body}>
                  <span className={styles.msTitle}>
                    <span className="visually-hidden">Milestone: </span>
                    {r.milestone.title}
                  </span>
                </div>
              </li>
            ) : (
              <li key={r.log.meta.slug} id={`log-${String(r.log.meta.n).padStart(2, "0")}`} className={styles.row}>
                <span className={styles.date}>{formatDayMonth(r.date)}</span>
                <span className={styles.rail}>
                  <span className={styles.dot} aria-hidden="true" />
                </span>
                <article className={styles.body}>
                  <h3 className={styles.logTitle}>
                    Log {String(r.log.meta.n).padStart(2, "0")} · {r.log.meta.title}
                  </h3>
                  <time className={styles.muted} dateTime={r.log.meta.date}>
                    {formatLongDate(r.log.meta.date)}
                  </time>
                  <ExpectedHappened expected={r.log.meta.expected} happened={r.log.meta.happened} />
                  {r.log.meta.broke && (
                    <p className={styles.broke}>
                      <b>Broke</b>
                      {r.log.meta.broke}
                    </p>
                  )}
                  <div className={styles.prose}>
                    <MDXRemote source={r.log.source} components={mdxComponents} options={mdxOptions} />
                  </div>
                </article>
              </li>
            ),
          )}
        </ol>
      </section>

      {behind.length > 0 && (
        <section className={styles.section} aria-labelledby="raised-heading">
          <h2 id="raised-heading" className={styles.h2}>
            Questions this build raised
          </h2>
          <CardGrid>
            {behind.map((e) => (
              <ExplorationCard key={e.meta.slug} data={toExplorationCard(e, topics, todayIso())} />
            ))}
          </CardGrid>
        </section>
      )}

      {meta.parts.length > 0 && (
        <section className={styles.section} aria-labelledby="parts-heading">
          <h2 id="parts-heading" className={styles.h2}>
            Parts
          </h2>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Part</th>
                  <th scope="col">Qty</th>
                  <th scope="col">Note</th>
                </tr>
              </thead>
              <tbody>
                {meta.parts.map((p) => (
                  <tr key={p.name}>
                    <td>{p.url ? <a href={p.url}>{p.name}</a> : p.name}</td>
                    <td>{p.qty}</td>
                    <td>{p.note ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {meta.files.length > 0 && (
        <section className={styles.section} aria-labelledby="files-heading">
          <h2 id="files-heading" className={styles.h2}>
            Files
          </h2>
          <ul className={styles.files}>
            {meta.files.map((f) => (
              <li key={f.href}>
                <a href={f.href}>
                  <Icon name="build-files" size={16} />
                  {f.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="discussion" className={styles.section} aria-label="Discussion">
        <BuildDiscussion engagement={engagement} />
      </section>
    </div>
  );
}
