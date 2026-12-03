import type { ReactNode } from "react";
import Link from "next/link";
import { mdxComponents } from "@/components/mdx/MDXComponents";
import { resourceId } from "@/lib/loaders/resourceId";
import type { Trail } from "@/lib/trail";
import styles from "./storyComponents.module.css";

/** Which trail steps an index.mdx shows (its <TrailStep n={…} /> style tags). */
export function stepsInStory(source: string): number[] {
  const out = new Set<number>();
  for (const m of source.matchAll(/<(?:TrailStep|DeadEnd|Experiment|Insight)\s+n=\{?"?(\d+)"?\}?\s*\/>/g)) out.add(Number(m[1]));
  return [...out].sort((a, b) => a - b);
}

/** The target of /<slug>#trail-step-N links. */
const anchorId = (n: number | string) => `trail-step-${Number(n)}`;

/** MDX components for an exploration's story. <TrailStep n={4} /> is an
 *  invisible anchor; <DeadEnd n />, <Experiment n /> and <Insight n /> are
 *  quiet asides drawn from trail.json (a thin rule, a grey label, no step
 *  numbers: the story never narrates the trail). <Episode n={1}>Title</Episode>
 *  is a section heading with id="episode-1". */
export function storyMdxComponents(slug: string, trail: Trail | null) {
  const H2 = mdxComponents.h2;
  const stepOf = (n: number | string) => trail?.steps.find((s) => s.n === Number(n));

  function Aside({ n, label, children }: { n: number | string; label: string; children: ReactNode }) {
    return (
      <aside id={anchorId(n)} className={styles.aside} data-story-aside>
        <span className={styles.label}>{label}</span>
        {children}
      </aside>
    );
  }

  return {
    ...mdxComponents,
    TrailStep: ({ n }: { n: number | string }) => <span id={anchorId(n)} className={styles.anchor} aria-hidden="true" />,
    DeadEnd: ({ n }: { n: number | string }) => {
      const step = stepOf(n);
      if (!trail || step?.kind !== "deadEnd") return null;
      const resource = trail.resources.find((r) => r.key === step.resource);
      return (
        <Aside n={n} label="Dead end">
          {resource && (
            <Link href={`/resources/${resourceId(resource.key)}`} className={styles.title}>
              {resource.title}
            </Link>
          )}
          {step.why && <p className={styles.text}>{step.why}</p>}
        </Aside>
      );
    },
    Experiment: ({ n }: { n: number | string }) => {
      const step = stepOf(n);
      if (step?.kind !== "experiment") return null;
      return (
        <Aside n={n} label="Experiment">
          <span className={styles.title}>{step.title}</span>
          {step.tried && <p className={styles.text}>{step.tried}</p>}
          {step.saw && <p className={styles.text}>{step.saw}</p>}
        </Aside>
      );
    },
    Insight: ({ n }: { n: number | string }) => {
      const step = stepOf(n);
      if (step?.kind !== "insight") return null;
      return (
        <Aside n={n} label="Insight">
          <p className={styles.text}>{step.text}</p>
        </Aside>
      );
    },
    Episode: ({ n, children }: { n: number; children: ReactNode }) => (
      <H2 id={`episode-${n}`}>{children}</H2>
    ),
  };
}
