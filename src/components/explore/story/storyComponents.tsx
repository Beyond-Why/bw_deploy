import type { ReactNode } from "react";
import { mdxComponents } from "@/components/mdx/MDXComponents";
import type { Trail } from "@/lib/trail";
import { StepCard } from "./StepCard";

/** Which trail steps an index.mdx shows (its <TrailStep n={…} /> style tags). */
export function stepsInStory(source: string): number[] {
  const out = new Set<number>();
  for (const m of source.matchAll(/<(?:TrailStep|DeadEnd|Experiment|Insight)\s+n=\{?"?(\d+)"?\}?\s*\/>/g)) out.add(Number(m[1]));
  return [...out].sort((a, b) => a - b);
}

/** MDX components for an exploration's story. <TrailStep n={4} />, <DeadEnd n />,
 *  <Experiment n /> and <Insight n /> render that step from trail.json;
 *  <Episode n={1}>Title</Episode> is a section heading with id="episode-1". */
export function storyMdxComponents(slug: string, trail: Trail | null, explorationTitles: Record<string, string> = {}) {
  const H2 = mdxComponents.h2;

  function TrailStepCard({ n }: { n: number | string }) {
    const step = trail?.steps.find((s) => s.n === Number(n));
    if (!trail || !step) return null;
    return (
      <StepCard
        step={step}
        trail={trail}
        slug={slug}
        variant={step.kind === "source" ? "margin" : "inline"}
        explorationTitles={explorationTitles}
      />
    );
  }

  return {
    ...mdxComponents,
    TrailStep: TrailStepCard,
    DeadEnd: TrailStepCard,
    Experiment: TrailStepCard,
    Insight: TrailStepCard,
    Episode: ({ n, children }: { n: number; children: ReactNode }) => (
      <H2 id={`episode-${n}`}>{children}</H2>
    ),
  };
}
