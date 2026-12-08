import Image, { getImageProps } from "next/image";
import Link from "next/link";
import type { ExplorationCardData, TasteTurn } from "@/lib/explore";
import { MotifArt } from "./MotifArt";
import { DraftPill } from "@/components/ui/DraftPill";
import { SaveButton } from "./SaveButton";
import styles from "./ExplorationCard.module.css";
import tones from "./tones.module.css";

export function explorationHref(slug: string) {
  return `/${slug}`;
}

/** The card grid: 4 columns from 1400px (in a 1200px page), 3 from 900px, 2 from 560px. */
const GRID_SIZES = "(min-width: 1400px) 300px, (min-width: 900px) 33vw, (min-width: 560px) 50vw, 100vw";

/** 16:9 thumbnail with nothing on it: the image, or motif art on its tone. */
export function Thumbnail({
  data,
  sizes = GRID_SIZES,
  className,
  children,
}: {
  data: Pick<ExplorationCardData, "thumbnail" | "tone" | "motif" | "draft">;
  sizes?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`${styles.thumb} ${tones[data.tone]}${className ? ` ${className}` : ""}`}>
      {data.thumbnail ? (
        <Image src={data.thumbnail} alt="" fill sizes={sizes} className={styles.image} />
      ) : (
        <MotifArt motif={data.motif} />
      )}
      {data.draft && <DraftPill badge />}
      {children}
    </div>
  );
}

function Meta({ data, children }: { data: ExplorationCardData; children?: React.ReactNode }) {
  return (
    <span className={styles.meta}>
      <span>
        {data.topic} · {data.minutes} min read · {data.age}
      </span>
      {children}
    </span>
  );
}

const TURN_CLASS: Record<TasteTurn["kind"], string> = {
  deadEnd: styles.dead,
  experiment: styles.exp,
  source: "",
};

interface ExplorationCardProps {
  data: ExplorationCardData;
  /** "grid": the standard card, which lifts into the hovered card.
   *  "feature": the larger "New this week" card with its teaser. */
  variant?: "grid" | "feature";
  /** Heading level for the title; cards sit under an h2 by default. */
  headingLevel?: "h2" | "h3" | "h4";
  /** The thumbnail's sizes when the card isn't in the full-width grid. */
  sizes?: string;
  /** For the save button: whether the reader is signed in and has saved it. */
  signedIn?: boolean;
  saved?: boolean;
}

/** The exploration card (docs/design/v2/reference/card.html). Resting: the
 *  thumbnail, the title and one meta line. On pointer devices it lifts into
 *  a taller card after 350ms (pure CSS), and also when focus moves into it:
 *  the save button, the teaser fading out, and a taste of the trail. The
 *  whole card is one link to the story; the save button is the only other
 *  control. */
export function ExplorationCard({
  data,
  variant = "grid",
  headingLevel: H = "h3",
  signedIn = false,
  saved = false,
  sizes = GRID_SIZES,
}: ExplorationCardProps) {
  const href = explorationHref(data.slug);
  const label = `${data.title}. Read the story`;

  if (variant === "feature") {
    return (
      <article className={`${styles.card} ${styles.feature}`}>
        <Thumbnail data={data} sizes="(min-width: 900px) 40vw, 100vw" />
        <H className={styles.featureTitle}>{data.title}</H>
        <Meta data={data} />
        <p className={styles.featureTeaser}>{data.teaser}</p>
        <Link href={href} className={styles.hit} aria-label={label} />
      </article>
    );
  }

  const { taste } = data;
  // Photo cards: the hover card sits on its own thumbnail, blurred. A small
  // copy is enough under a 38px blur; CSS loads it only on hover.
  const blur =
    data.thumbnail && !data.tint
      ? getImageProps({ src: data.thumbnail, alt: "", width: 128, height: 72, quality: 50 }).props.src
      : null;
  const popStyle = blur
    ? ({ "--blur": `url("${blur}")` } as React.CSSProperties)
    : data.tint
      ? ({ "--tone": data.tint } as React.CSSProperties)
      : undefined;
  return (
    <article className={styles.card}>
      <div className={styles.base}>
        <Thumbnail data={data} sizes={sizes} />
        <H className={styles.title}>{data.title}</H>
        <Meta data={data}>
          {/* Touch devices have no hovered card, so save sits here (CSS shows it only there). */}
          <SaveButton
            inline
            id={data.id}
            slug={data.slug}
            title={data.title}
            topic={data.topic}
            thumbnail={data.thumbnail ?? null}
            saved={saved}
            signedIn={signedIn}
          />
        </Meta>
      </div>

      <div
        className={`${styles.pop} ${tones[data.tone]}${blur ? ` ${styles.photo}` : ""}`}
        style={popStyle}
        data-pop
      >
        {blur && <span className={styles.blur} aria-hidden="true" />}
        <Thumbnail data={data} sizes={sizes} className={blur ? styles.popThumb : undefined}>
          <SaveButton
            id={data.id}
            slug={data.slug}
            title={data.title}
            topic={data.topic}
            thumbnail={data.thumbnail ?? null}
            saved={saved}
            signedIn={signedIn}
          />
        </Thumbnail>
        <span className={styles.popTitle}>{data.title}</span>
        <Meta data={data} />
        <p className={styles.teaser}>{data.teaser}</p>
        {taste && taste.turns.length > 0 && (
          <div className={styles.trail}>
            <span className={styles.cap}>{taste.heading}</span>
            <ol className={styles.taste}>
              {taste.turns.map((t) => (
                <li key={t.n} className={`${styles.turn} ${TURN_CLASS[t.kind]}`}>
                  {t.kind === "deadEnd" && <span className="visually-hidden">Dead end: </span>}
                  {t.kind === "experiment" && <span className="visually-hidden">Experiment: </span>}
                  <span>{t.text}</span>
                  {t.hint && <span className={styles.hint}>{t.hint}</span>}
                </li>
              ))}
            </ol>
            <span className={styles.more}>
              + {taste.more} more {taste.more === 1 ? "step" : "steps"}
              {taste.open > 0 && (
                <>
                  {" · "}
                  <span className={styles.open}>
                    {taste.open} {taste.open === 1 ? "question" : "questions"} still open
                  </span>
                </>
              )}
            </span>
          </div>
        )}
        <Link href={href} className={`${styles.hit} ${styles.popHit}`} aria-label={label} tabIndex={-1} />
      </div>

      <Link href={href} className={styles.hit} aria-label={label} />
    </article>
  );
}

/** The card grid: 3 per row from 900px, 2 from 560px, 1 on phones.
 *  `popular` (Most Popular): one row only, 4 from 1400px, 3 from 900px,
 *  2 from 560px and 2 stacked on phones; extra cards are hidden. */
export function CardGrid({ popular = false, children }: { popular?: boolean; children: React.ReactNode }) {
  return <div className={popular ? `${styles.grid} ${styles.popular}` : styles.grid}>{children}</div>;
}
