import Link from "next/link";
import { Icon, type IconName } from "@/components/icons/Icon";
import { SOURCE_ICON, STEP_ICON } from "@/components/icons/iconPaths";
import { formatDuration, typeLabel } from "@/lib/explore";
import { resourceId } from "@/lib/loaders/resourceId";
import { trailStepHref } from "@/lib/explore";
import type { LinkLabel, Resource, Step, Trail } from "@/lib/trail";
import styles from "./StepCard.module.css";

const KIND_WORD: Record<Step["kind"], string> = {
  question: "Question",
  source: "Source",
  deadEnd: "Dead end",
  insight: "Insight",
  experiment: "Experiment",
  now: "What I think now",
  openThread: "Open thread",
};

function icon(step: Step, resource?: Resource): IconName {
  if (step.kind === "source" && resource) return SOURCE_ICON[resource.type];
  return STEP_ICON[step.kind];
}

function Refs({ ns, label, slug }: { ns?: number[]; label: string; slug: string }) {
  if (!ns?.length) return null;
  return (
    <span className={styles.note}>
      <b>{label}</b>
      {ns.map((n) => (
        <a key={n} href={trailStepHref(slug, n)} className={styles.ref} aria-label={`Step ${n}`}>
          {n}
        </a>
      ))}
    </span>
  );
}

export interface StepCardProps {
  step: Step;
  trail: Pick<Trail, "resources" | "links">;
  /** The exploration the step belongs to, for links to its trail view. */
  slug: string;
  /** inline: in the story column. margin: beside it on wide screens (sources).
   *  list: the ?view=trail step list, which also shows incoming links. */
  variant?: "inline" | "margin" | "list";
  /** Where open threads lead, resolved by the page: slug → title. */
  explorationTitles?: Record<string, string>;
  /** Adds id="step-N" (the target of #step-N links). */
  anchor?: boolean;
}

/** One trail step as a small card (docs/design/v2/reference/home-phone.html, .sc). */
export function StepCard({ step, trail, slug, variant = "inline", explorationTitles = {}, anchor = true }: StepCardProps) {
  const resource =
    step.kind === "source" || step.kind === "deadEnd" ? trail.resources.find((r) => r.key === step.resource) : undefined;

  const tone =
    step.kind === "insight" || step.kind === "now"
      ? styles.ins
      : step.kind === "openThread"
        ? styles.open
        : step.kind === "deadEnd"
          ? styles.dead
          : "";

  let label = `${step.n} · ${KIND_WORD[step.kind]}`;
  if (step.kind === "source" && resource) label = `${step.n} · ${typeLabel(resource.type)}${step.locator ? ` · ${step.locator}` : ""}`;
  if (step.kind === "deadEnd" && resource) label = `${step.n} · Dead end · ${typeLabel(resource.type)}`;

  const incoming =
    variant === "list" ? trail.links.filter((l) => l.to === step.n && l.from !== step.n - 1) : [];

  return (
    <div
      id={anchor ? `step-${step.n}` : undefined}
      data-step={step.n}
      className={[styles.card, tone, variant === "margin" && styles.margin].filter(Boolean).join(" ")}
    >
      <span className={styles.label}>
        <Icon name={icon(step, resource)} size={14} className={styles.icon} />
        {label}
      </span>

      {resource ? (
        <Link href={`/resources/${resourceId(resource.key)}`} className={styles.title}>
          <span className={styles.u}>{resource.title}</span>
        </Link>
      ) : step.kind === "experiment" ? (
        <span className={styles.title}>{step.title}</span>
      ) : step.kind === "openThread" && step.next ? (
        <Link href={`/explore/${step.next}`} className={styles.title}>
          <span className={styles.u}>{step.text}</span>
        </Link>
      ) : (
        <span className={styles.title}>{"text" in step ? step.text : ""}</span>
      )}

      {step.kind === "source" && (
        <>
          {step.took && (
            <span className={styles.note}>
              <b>What I took</b>
              {step.took}
            </span>
          )}
          {step.led && (
            <span className={styles.note}>
              <b>Where it led</b>
              {step.led}
            </span>
          )}
        </>
      )}
      {step.kind === "deadEnd" && (
        <>
          {step.why && (
            <span className={styles.note}>
              <b>Why it failed</b>
              {step.why}
            </span>
          )}
          {step.led && (
            <span className={styles.note}>
              <b>Where it led</b>
              {step.led}
            </span>
          )}
        </>
      )}
      {step.kind === "experiment" && (
        <>
          {step.tried && (
            <span className={styles.note}>
              <b>Tried</b>
              {step.tried}
            </span>
          )}
          {step.saw && (
            <span className={styles.note}>
              <b>Saw</b>
              {step.saw}
            </span>
          )}
          {step.media?.length ? (
            <span className={styles.note}>
              <b>Media</b>
              {step.media.length} {step.media.length === 1 ? "file" : "files"}
              {step.duration ? ` · ${formatDuration(step.duration)}` : ""}
            </span>
          ) : null}
        </>
      )}
      {(step.kind === "insight" || step.kind === "now") && <Refs ns={step.from} label="From" slug={slug} />}
      {step.kind === "openThread" && (
        <span className={styles.note}>
          {step.next ? `Became: ${explorationTitles[step.next] ?? step.next}` : "Not explored yet"}
        </span>
      )}
      {incoming.length > 0 && (
        <span className={styles.note}>
          <b>Linked from</b>
          {incoming.map((l: { from: number; label: LinkLabel }) => (
            <span key={l.from} className={styles.inLink}>
              <a href={trailStepHref(slug, l.from)} className={styles.ref} aria-label={`Step ${l.from}`}>
                {l.from}
              </a>
              {l.label}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}
