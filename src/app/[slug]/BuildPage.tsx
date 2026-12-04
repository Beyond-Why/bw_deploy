import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import "@/components/mdx/katex";
import { mdxComponents } from "@/components/mdx/MDXComponents";
import { mdxOptions } from "@/components/mdx/mdxOptions";
import { BuildActions, BuildDiscussion } from "@/components/build/BuildEngagement";
import { SidePanel } from "@/components/panel/SidePanel";
import { Countdown } from "@/components/build/Countdown";
import { LiveDot } from "@/components/build/BuildBanner";
import { LogList, type LogListRow } from "@/components/build/LogList";
import { LogPhotos } from "@/components/build/LogPhotos";
import { LogRefs } from "@/components/build/LogRefs";
import { Timeline, buildTimeline } from "@/components/build/Timeline";
import { MotifArt } from "@/components/explore/MotifArt";
import tones from "@/components/explore/tones.module.css";
import { Icon } from "@/components/icons/Icon";
import { StatusPill } from "@/components/library/StatusPill";
import { DraftPill } from "@/components/ui/DraftPill";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildNumber, nextMilestone } from "@/lib/build";
import { formatDayMonth } from "@/lib/dates";
import { getEngagement } from "@/lib/engagement";
import { getBuild, getBuilds, getExplorations, getResources, getTopics, toBuildData, toLogRefs, topicLabel } from "@/lib/loaders";
import { todayIso } from "@/lib/today";
import { breadcrumbJsonLd, creativeWorkJsonLd, pageMetadata } from "@/lib/seo";
import Image from "next/image";
import styles from "./BuildPage.module.css";

export async function buildMetadata(slug: string): Promise<Metadata> {
  const b = await getBuild(slug);
  if (!b) notFound();
  return pageMetadata({
    title: `Build ${buildNumber(b.meta.number)}: ${b.meta.title}`,
    description: b.meta.description,
    path: `/${slug}`,
    noindex: b.meta.draft,
  });
}

/** A build at /<slug> (src/app/[slug]/page.tsx picks this or an exploration). */
export async function BuildPage({ slug, resume }: { slug: string; resume?: string }) {
  const build = await getBuild(slug);
  if (!build) notFound();
  const { meta, logs } = build;

  const [topics, explorations, entries, resources] = await Promise.all([getTopics(), getExplorations(), getBuilds(), getResources()]);
  const entry = entries.find((b) => b.meta.slug === slug)!;
  const data = toBuildData(entry, { explorations, topics });
  const topic = topicLabel(topics, meta.topic);
  const next = nextMilestone(data.milestones);
  const num = buildNumber(meta.number);
  const path = `/${slug}`;
  const today = todayIso();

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

  // The hero: the thumbnail, else the newest log photo, else the motif art.
  const hero = meta.thumbnail
    ? { src: meta.thumbnail, alt: meta.thumbnailAlt ?? "" }
    : (logs.find((l) => l.meta.photos.length)?.meta.photos[0] ?? null);

  const behind = explorations.filter((e) => meta.explorations.includes(e.meta.slug));

  const structuredData = [
    creativeWorkJsonLd({
      name: `Build ${num}: ${meta.title}`,
      description: meta.description,
      path,
      images: [`${path}/opengraph-image/card`, meta.thumbnail ?? undefined],
      dateCreated: new Date(meta.started),
      dateModified: logs[0] ? new Date(logs[0].meta.date) : undefined,
      about: behind.map((e) => ({ name: e.meta.title, path: `/${e.meta.slug}` })),
    }),
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Builds", path: "/#builds" },
      { name: meta.title, path },
    ]),
  ];

  // Newest first: logs and the milestones reached, on one rail.
  const rows: LogListRow[] = [
    ...logs.map((l) => ({ date: l.meta.date, log: l, ms: null })),
    ...meta.milestones.filter((m) => m.done).map((m) => ({ date: m.date, log: null, ms: m })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date) || (a.log ? -1 : 1) - (b.log ? -1 : 1))
    .map((r): LogListRow => {
      if (r.ms) {
        return {
          key: `m-${r.date}-${r.ms.title}`,
          kind: "milestone",
          className: `${styles.row} ${styles.ms}`,
          node: (
            <>
              <span className={styles.date}>{formatDayMonth(r.date)}</span>
              <span className={styles.rail}>
                <Icon name="mark-star" size={18} className={styles.star} />
              </span>
              <div className={styles.body}>
                <span className={styles.phoneDate} aria-hidden="true">
                  {formatDayMonth(r.date)}
                </span>
                <span className={styles.msTitle}>
                  <span className="visually-hidden">Milestone: </span>
                  {r.ms.title}
                </span>
              </div>
            </>
          ),
        };
      }
      const l = r.log!;
      const n = buildNumber(l.meta.n);
      const photos = l.meta.photos;
      const refs = toLogRefs(l.meta.refs, { resources, explorations, topics, today });
      const notes = (
        [
          ["Expected", l.meta.expected],
          ["Happened", l.meta.happened],
          ["Broke", l.meta.broke],
        ] as const
      ).filter(([, v]) => v);
      const text = (
        <div className={styles.prose}>
          <MDXRemote source={l.source} components={mdxComponents} options={mdxOptions} />
        </div>
      );
      return {
        key: l.meta.slug,
        kind: "log",
        id: `log-${n}`,
        className: `${styles.row} ${refs.length ? styles.hasRefs : ""}`,
        node: (
          <>
            <span className={styles.date}>
              <time dateTime={l.meta.date}>{formatDayMonth(l.meta.date)}</time>
            </span>
            <span className={styles.rail}>
              <span className={styles.dot} aria-hidden="true" />
            </span>
            <article className={styles.body}>
              <span className={styles.phoneDate} aria-hidden="true">
                {formatDayMonth(l.meta.date)}
              </span>
              <h3 className={styles.logTitle}>
                Log {n} · {l.meta.title}
              </h3>
              {photos.length === 1 ? (
                <div className={styles.side}>
                  {text}
                  <LogPhotos photos={photos} label={`Log ${n}`} />
                </div>
              ) : (
                <>
                  {text}
                  <LogPhotos photos={photos} label={`Log ${n}`} />
                </>
              )}
              {notes.length > 0 && (
                <p className={styles.quiet}>
                  {notes.map(([k, v]) => (
                    <span key={k}>
                      <b>{k}</b>
                      {v}
                    </span>
                  ))}
                </p>
              )}
            </article>
            {refs.length > 0 && (
              <div className={styles.refs}>
                <LogRefs refs={refs} />
              </div>
            )}
          </>
        ),
      };
    });

  return (
    <div
      className={meta.color ? `${styles.page} ${styles.colored}` : styles.page}
      style={meta.color ? ({ "--build-base": meta.color.base } as React.CSSProperties) : undefined}
    >
      {!meta.draft && <JsonLd data={structuredData} />}
      <div className={`${styles.hero} ${tones[meta.tone]}`}>
        {hero ? (
          <Image src={hero.src} alt={hero.alt} fill priority sizes="100vw" className={styles.heroImage} />
        ) : (
          <MotifArt motif={meta.motif} />
        )}
      </div>

      <div className={styles.wrap}>
        <header className={styles.header}>
          <span className={styles.number} aria-hidden="true">
            {num}
          </span>
          <div className={styles.kickerRow}>
            <span className={styles.kicker}>Build · {topic}</span>
            {data.status === "in-progress" && logs[0] ? (
              <LiveDot date={logs[0].meta.date} today={today} />
            ) : (
              <StatusPill status={data.status} kind="build" />
            )}
            {meta.draft && <DraftPill />}
          </div>
          <h1 className={styles.title}>
            <span className="visually-hidden">Build {num}: </span>
            {meta.title}
          </h1>
          <p className={styles.description}>{meta.description}</p>
          <div className={styles.headRow}>
            <BuildActions engagement={engagement} title={`Build ${num}: ${meta.title}`} />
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
          </div>
        </header>

        <div className={styles.across}>
          <Timeline entries={buildTimeline(data.milestones, data.logs)} direction="across" />
        </div>

        {build.source.trim() && (
          <div className={styles.overview}>
            <MDXRemote source={build.source} components={mdxComponents} options={mdxOptions} />
          </div>
        )}

        <section className={styles.logSection} aria-labelledby="logs-heading">
          <h2 id="logs-heading" className={styles.h2}>
            Build log
          </h2>
          {rows.length === 0 && <p className={styles.muted}>No logs yet.</p>}
          <LogList rows={rows} className={styles.logs} moreClassName={styles.more} />
          <div className={styles.discussion}>
            <BuildDiscussion engagement={engagement} />
          </div>
        </section>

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
      </div>
      <SidePanel engagement={engagement} />
    </div>
  );
}
