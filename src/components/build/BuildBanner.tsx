import { StatusPill } from "@/components/library/StatusPill";
import { DraftPill } from "@/components/ui/DraftPill";
import { ButtonLink } from "@/components/ui/Button";
import { buildNumber, nextMilestone, type BuildData } from "@/lib/build";
import { formatDayMonth, relativeAge } from "@/lib/dates";
import { todayIso } from "@/lib/today";
import { BannerStage, type StageItem, type StageStar } from "./BannerStage";
import { Countdown } from "./Countdown";
import styles from "./BuildBanner.module.css";

/** How many logs with photos sit on the banner's timeline. */
const FILM = 4;

/** "Updated 2 days ago" with a live dot, while the build is active. */
export function LiveDot({ date, today, short = false }: { date: string; today: string; short?: boolean }) {
  const age = relativeAge(date, today);
  const text = short ? age : `Updated ${age === "Today" || age === "Yesterday" ? age.toLowerCase() : age}`;
  return (
    <span className={styles.live}>
      <i aria-hidden="true" />
      {text}
    </span>
  );
}

/** The newest 4 logs with photos, and the done milestones in their date
 *  range as stars on the line. `pos` counts columns from the left: a whole
 *  number sits between two logs, .5 beside a log from the same day. */
export function bannerFilm(build: BuildData): { items: StageItem[]; stars: StageStar[]; current: StageItem | null } {
  const toItem = (i: number): StageItem => {
    const l = build.logs[i];
    // Fallback photo: the previous (older) log's, then the build thumbnail.
    const photo = l.photo ?? build.logs.slice(i + 1).find((o) => o.photo)?.photo ?? null;
    return {
      key: l.slug,
      label: `Log ${buildNumber(l.n)} · ${formatDayMonth(l.date)}${i === 0 ? " · Latest" : ""}`,
      date: formatDayMonth(l.date),
      title: l.title,
      excerpt: l.excerpt ?? "",
      href: l.href ?? `/${build.slug}#log-${buildNumber(l.n)}`,
      photo,
    };
  };
  const withPhotos = build.logs.flatMap((l, i) => (l.photo ? [i] : [])).slice(0, FILM);
  const items = withPhotos.map(toItem);
  const dates = withPhotos.map((i) => build.logs[i].date);
  const oldest = dates[dates.length - 1];
  const stars = oldest
    ? build.milestones
        .filter((m) => m.done && m.date >= oldest)
        .map((m) => {
          const newer = dates.filter((d) => d > m.date).length;
          return { key: `${m.date}-${m.title}`, title: m.title, pos: dates.includes(m.date) ? newer + 0.5 : newer };
        })
    : [];
  return { items, stars, current: build.logs.length ? toItem(0) : null };
}

/** One build as a full-width band (not a card) that fades in and out of the
 *  page background (docs/design/v2/reference/build-banner.html). Left: the
 *  text. Right: the newest log's photo and caption, and a timeline of small
 *  photos that switch it (hover on desktop, tap on phones). */
export function BuildBanner({ build }: { build: BuildData }) {
  const num = buildNumber(build.number);
  const next = nextMilestone(build.milestones);
  const headingId = `build-${build.slug}-title`;
  const today = todayIso();
  const latest = build.logs[0];
  const film = bannerFilm(build);

  return (
    <section
      className={build.color ? `${styles.band} ${styles.colored}` : styles.band}
      style={build.color ? ({ "--build-base": build.color.base, "--build-glow": build.color.glow } as React.CSSProperties) : undefined}
      aria-labelledby={headingId}
    >
      <div className={styles.inner}>
        <span className={styles.number} aria-hidden="true">
          {num}
        </span>
        <div className={styles.kickerRow}>
          <span className={styles.kicker}>
            Build<span className={styles.kickerNum}> {num}</span> · {build.topic}
          </span>
          {build.status === "in-progress" && latest ? (
            <LiveDot date={latest.date} today={today} />
          ) : (
            <StatusPill status={build.status} kind="build" />
          )}
          {build.draft && <DraftPill />}
        </div>
        <h2 id={headingId} className={styles.title}>
          <span className="visually-hidden">Build {num}: </span>
          {build.title}
        </h2>
        <p className={styles.description}>{build.description}</p>
        {next && (
          <div className={styles.count}>
            <Countdown target={next.date} />
            <div className={styles.countText}>
              <span className={styles.label}>To the next milestone</span>
              <span className={styles.countName}>{next.title}</span>
            </div>
          </div>
        )}
        <div className={styles.actions}>
          <ButtonLink href={`/${build.slug}`} variant="solid">
            Follow the build
          </ButtonLink>
        </div>
        <div className={styles.media}>
          <BannerStage
            items={film.items}
            stars={film.stars}
            current={film.current}
            fallback={{
              thumbnail: build.thumbnail ?? null,
              thumbnailAlt: build.thumbnailAlt ?? null,
              motif: build.motif ?? "level",
              tone: build.tone ?? "peri",
            }}
          />
        </div>
      </div>
    </section>
  );
}
