import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BUILD_COLOR_NAMES, resolveBuildColor, worstTextContrast } from "@/lib/build-colors";
import { BuildBanner, bannerFilm } from "@/components/build/BuildBanner";
import { BannerStage } from "@/components/build/BannerStage";
import { Timeline, buildTimeline } from "@/components/build/Timeline";
import { ClipCard, ClipRow } from "@/components/explore/ClipCard";
import { CardGrid, ExplorationCard } from "@/components/explore/ExplorationCard";
import { QuickQuestions } from "@/components/explore/QuickQuestions";
import { SourceCard, SourceRow } from "@/components/explore/SourceCard";
import {
  TopicFilterProvider,
  TopicPicker,
  TopicPills,
  TopicScope,
} from "@/components/explore/TopicFilter";
import { topicFromParam } from "@/components/explore/topics";
import { TrailCounts } from "@/components/explore/TrailCounts";
import { EdgeOfMap } from "@/components/home/EdgeOfMap";
import { NowStrip } from "@/components/home/NowStrip";
import { Icon } from "@/components/icons/Icon";
import { ICONS, type IconName } from "@/components/icons/iconPaths";
import { StatusPill } from "@/components/library/StatusPill";
import { PhoneTabBar } from "@/components/ui/PhoneTabBar";
import { Poll } from "@/components/ui/Poll";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  BUILD,
  EXPERIMENTS,
  GUESS,
  NEW_THIS_WEEK,
  NOW_TILES,
  NOW_TILES_STALE,
  OPEN_THREADS,
  POPULAR,
  PREDICTION,
  QUICK,
  SAMPLE_TRAIL,
  SOURCES,
  START_ANYWHERE,
  TODAY,
  TOPICS,
} from "./sample";
import styles from "./page.module.css";

// Dev only. next.config.ts rewrites /dev/* to a 404 in production builds;
// this guard and noindex are a second line.
export const metadata: Metadata = {
  title: "UI kit",
  robots: { index: false, follow: false },
};

const SECTIONS = [
  ["tokens", "Tokens"],
  ["icons", "Icon"],
  ["trail-counts", "TrailCounts"],
  ["cards", "ExplorationCard"],
  ["heading", "SectionHeading"],
  ["now", "NowStrip"],
  ["topics", "TopicPills and the topic picker"],
  ["banner", "BuildBanner"],
  ["build-colors", "Build colours"],
  ["timeline", "Timeline"],
  ["expected", "Status pills"],
  ["quick", "QuickQuestions"],
  ["clips", "ClipCard"],
  ["sources", "SourceCard"],
  ["poll", "Poll"],
  ["edge", "EdgeOfMap"],
  ["tabbar", "Phone tab bar"],
] as const;

function KitSection({ id, title, note, children }: { id: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={`kit-${id}`}>
      <header className={styles.sectionHead}>
        <h2 id={`kit-${id}`} className={styles.kitTitle}>
          {title}
        </h2>
        {note && <p className={styles.kitNote}>{note}</p>}
      </header>
      {children}
    </section>
  );
}

const TOKEN_SWATCHES = [
  "--bg-primary", "--bg-surface", "--bg-elevated", "--bg-band",
  "--tone-peri", "--tone-sand", "--tone-sage", "--tone-clay",
  "--text-primary", "--text-secondary", "--text-muted",
  "--border-subtle", "--border-medium",
  "--accent", "--accent-strong", "--accent-text", "--accent-light",
  "--status-progress", "--status-complete", "--status-planned", "--status-paused",
];

export default async function KitPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { topic } = await searchParams;
  const all = [...POPULAR, ...START_ANYWHERE];

  return (
    <TopicFilterProvider topics={TOPICS} initial={topicFromParam(topic, TOPICS)}>
      <div className={styles.page}>
        <div className={styles.wrap}>
          <header className={styles.top}>
            <div>
              <p className={styles.kitNote}>Dev only · sample data · docs/design/v2/README.md</p>
              <h1 className={styles.h1}>UI kit</h1>
            </div>
          </header>
          <nav className={styles.toc} aria-label="Kit sections">
            {SECTIONS.map(([id, label]) => (
              <a key={id} href={`#kit-${id}`}>
                {label}
              </a>
            ))}
          </nav>

          <KitSection id="tokens" title="Tokens" note="New: --bg-band and --tone-*. Everything else maps to existing tokens.">
            <ul className={styles.swatches}>
              {TOKEN_SWATCHES.map((t) => (
                <li key={t}>
                  <span className={styles.swatch} style={{ background: `var(${t})` }} />
                  <code>{t}</code>
                </li>
              ))}
            </ul>
          </KitSection>

          <KitSection id="icons" title="Icon" note="36 icons and the timeline star, one <Icon> component. 1.75 stroke; 1.4 at 40px and up.">
            <ul className={styles.icons}>
              {(Object.keys(ICONS) as IconName[]).map((name) => (
                <li key={name}>
                  <Icon name={name} size={28} />
                  <span>{ICONS[name].label}</span>
                  <code>{name}</code>
                </li>
              ))}
            </ul>
            <div className={styles.sizes}>
              {[16, 20, 24, 32, 48].map((s) => (
                <span key={s}>
                  <Icon name="step-experiment" size={s} />
                  <code>{s}</code>
                </span>
              ))}
            </div>
          </KitSection>

          <KitSection id="trail-counts" title="TrailCounts" note="Card: words for screen readers only. Header: words visible. Chip: experiments only.">
            <div className={styles.stack}>
              <TrailCounts summary={SAMPLE_TRAIL.summary} />
              <TrailCounts summary={{ sources: 4, deadEnds: 0, experiments: 0, openThreads: 0 }} />
              <TrailCounts summary={SAMPLE_TRAIL.summary} variant="header" />
              <TrailCounts summary={SAMPLE_TRAIL.summary} only={["experiments"]} size="sm" />
            </div>
          </KitSection>

          <KitSection id="cards" title="ExplorationCard" note="Hover a card (pointer devices) or tab into it: the hover card opens after 350ms. The fourth card has a full trail behind it.">
            <SectionHeading level="display" label="Most popular" subtitle="The trails people walk the most" action={{ href: "/explore", label: "See all" }} id="kit-popular" />
            <CardGrid>
              {POPULAR.map((c) => (
                <ExplorationCard key={c.slug} data={c} />
              ))}
            </CardGrid>
          </KitSection>

          <KitSection id="heading" title="SectionHeading" note="level='display' is new; the existing levels are unchanged.">
            <SectionHeading level="display" label="Start anywhere" subtitle="One question each. No order needed." action={{ href: "/explore", label: "See all" }} />
            <SectionHeading level="display" label="Quick questions" subtitle="Tap one. The answer is somewhere on the site." />
            <SectionHeading label="Existing 'section' level" meta="4" />
          </KitSection>

          <KitSection id="now" title="NowStrip" note={`Request date ${TODAY}. One band, no boxes or icons. Below it, a set of two columns: fewer than 3, so nothing renders.`}>
            <NowStrip tiles={NOW_TILES} today={TODAY} />
            <div className={styles.empty}>
              <NowStrip tiles={NOW_TILES_STALE} today={TODAY} />
              <span>(stale strip: hidden)</span>
            </div>
          </KitSection>

          <KitSection id="topics" title="TopicPills and the topic picker" note="Both share one state and set ?topic=. The pills stick under the nav while this section scrolls.">
            <div className={styles.fakeNav}>
              <span className={styles.fakeLogo}>Beyond Why</span>
              <TopicPicker />
            </div>
            <TopicPills />
            <div className={styles.afterPills}>
              <CardGrid>
                {all.map((c) => (
                  <TopicScope key={c.slug} topic={c.topic} hasExperiment={(c.summary?.experiments ?? 0) > 0}>
                    <ExplorationCard data={c} />
                  </TopicScope>
                ))}
              </CardGrid>
            </div>
          </KitSection>
        </div>

        <div className={styles.wrap}>
          <header className={styles.sectionHead} id="kit-banner-head">
            <h2 id="kit-banner" className={styles.kitTitle}>
              BuildBanner
            </h2>
            <p className={styles.kitNote}>Full width. Hover (tap on phones) a small photo to switch the big one. Under 900px: one column.</p>
          </header>
        </div>
        <BuildBanner build={BUILD} />

        <div className={styles.wrap}>
          <header className={styles.sectionHead}>
            <h2 id="kit-build-colors" className={styles.kitTitle}>
              Build colours
            </h2>
            <p className={styles.kitNote}>
              Optional <code>color:</code> on a build: one of the six, or any dark #rrggbb. Without it the banner stays as above. The
              ratio is the lowest text contrast on the colour&apos;s brightest point.
            </p>
          </header>
          <div className={styles.swatches} data-build-swatches>
            {BUILD_COLOR_NAMES.map((name) => {
              const c = resolveBuildColor(name)!;
              return (
                <div key={name} className={styles.swatch}>
                  <i style={{ background: `radial-gradient(120% 140% at 85% 20%, ${c.glow}, ${c.base} 55%, var(--bg-primary))` }} />
                  <b>{name}</b>
                  <span>
                    {c.base} · {worstTextContrast(c).toFixed(2)}:1
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        {BUILD_COLOR_NAMES.map((name) => {
          const c = resolveBuildColor(name)!;
          return (
            <div key={name} data-build-color={name}>
              <div className={styles.wrap}>
                <p className={styles.kitNote}>{name}</p>
              </div>
              <BuildBanner build={{ ...BUILD, color: { base: c.base, glow: c.glow } }} />
            </div>
          );
        })}

        <div className={styles.wrap}>
          <KitSection id="film" title="Banner timeline: 2, 3 and 4 photos" note="The photos spread across the full width; a milestone star sits between the logs it falls between.">
            {[2, 3, 4].map((n) => {
              const film = bannerFilm(filmBuild(n));
              return (
                <div key={n} className={styles.surface} data-film-fixture={n} style={{ maxWidth: 640 }}>
                  <BannerStage items={film.items} stars={film.stars} current={film.current} fallback={{ thumbnail: null, thumbnailAlt: null, motif: "level", tone: "sand" }} />
                </div>
              );
            })}
          </KitSection>
        </div>

        <div className={styles.wrap}>
          <KitSection id="timeline" title="Timeline" note="A star for a milestone, a circle for a log, one solid line. Only what has happened; the countdown says what is next.">
            <div className={styles.surface}>
              <Timeline entries={buildTimeline(BUILD.milestones, BUILD.logs)} direction="across" />
            </div>
            <div className={styles.surface}>
              <Timeline entries={buildTimeline(BUILD.milestones, BUILD.logs, { notes: true })} direction="down" />
            </div>
          </KitSection>

          <KitSection id="expected" title="Status pills">
            <div className={styles.pills}>
              <StatusPill status="in-progress" kind="build" />
              <StatusPill status="complete" kind="build" />
              <StatusPill status="planned" kind="build" />
              <StatusPill status="paused" kind="build" />
            </div>
          </KitSection>

          <KitSection id="quick" title="QuickQuestions" note="Authored questions that open in place (one at a time; #q-<slug> opens one). With the 'New this week' card.">
            <div className={styles.duo}>
              <div>
                <SectionHeading level="display" label="Quick questions" subtitle="Tap one. The answer is somewhere on the site." />
                <QuickQuestions items={QUICK} />
              </div>
              <div>
                <SectionHeading level="display" label="New this week" subtitle="Published 3 days ago" />
                <ExplorationCard data={NEW_THIS_WEEK} variant="feature" />
              </div>
            </div>
          </KitSection>

          <KitSection id="clips" title="ClipCard" note="Trail experiments and a build-log clip (the third). The last one has no video, so no chip.">
            <SectionHeading level="display" label="Clips" subtitle="Experiments from the trails and clips from the build logs." />
            <ClipRow>
              {EXPERIMENTS.map((e) => (
                <ClipCard key={e.key} data={e} />
              ))}
            </ClipRow>
          </KitSection>

          <KitSection id="sources" title="SourceCard" note="Five in the data; the one used in a single trail doesn't render.">
            <SectionHeading level="display" label="Sources worth your time" subtitle="Each one turned up in more than one trail" action={{ href: "/resources", label: "All sources" }} />
            <SourceRow>
              {SOURCES.map((s) => (
                <SourceCard key={s.id} data={s} />
              ))}
            </SourceRow>
          </KitSection>

          <KitSection id="poll" title="Poll" note="Visual states only. Left: before voting. Right: after (sample numbers). Tap to switch.">
            <div className={styles.duoEven}>
              <Poll {...PREDICTION} />
              <Poll {...GUESS} initialChoice="light" />
            </div>
          </KitSection>
        </div>

        <div className={styles.wrap}>
          <header className={styles.sectionHead}>
            <h2 id="kit-edge" className={styles.kitTitle}>
              EdgeOfMap
            </h2>
          </header>
          <EdgeOfMap threads={OPEN_THREADS} />

          <KitSection id="tabbar" title="Phone tab bar" note="Shown here at every width. The real one is fixed to the bottom under 768px (narrow this window to see it).">
            <PhoneTabBar demo current="/" />
            <PhoneTabBar />
          </KitSection>
        </div>
      </div>
    </TopicFilterProvider>
  );
}

const FILM_PHOTOS = ["sample-pcb", "sample-parts-bench", "sample-soldering", "sample-motors"];

/** The sample build with its newest n logs, each with a photo (kit fixture). */
function filmBuild(n: number): typeof BUILD {
  const dates = ["2026-12-02", "2026-11-29", "2026-11-26", "2026-11-22"];
  const logs = dates.slice(0, n).map((date, i) => ({
    n: n - i,
    slug: `fixture-${n - i}`,
    title: `Fixture log ${n - i}`,
    date,
    href: `/builds/esp32-drone#log-0${n - i}`,
    photo: { src: `/builds/esp32-drone/${FILM_PHOTOS[i]}.webp`, alt: `Fixture photo ${i + 1}` },
    excerpt: "Kit fixture.",
  }));
  return { ...BUILD, logs, milestones: [{ title: "Firmware flashed", date: "2026-11-30", done: true }] };
}

