import type { ReactNode } from "react";
import { mdxComponents } from "@/components/mdx/MDXComponents";
import InstructionStep from "@/components/mdx/Step";
import type { Trail } from "@/lib/trail";
import { StepCard } from "./StepCard";

/** Which trail steps an index.mdx shows, from its <Step n={…} /> style tags
 *  (the trail rail links the others to the trail view). */
export function stepsInStory(source: string): number[] {
  const out = new Set<number>();
  for (const m of source.matchAll(/<(?:Step|DeadEnd|Experiment|Insight)\s+n=\{?"?(\d+)"?\}?\s*\/>/g)) out.add(Number(m[1]));
  return [...out].sort((a, b) => a - b);
}

/** MDX components for an exploration's story. <Step n={4} />, <DeadEnd n />,
 *  <Experiment n /> and <Insight n /> render that step from trail.json;
 *  <Episode n={1}>Title</Episode> is a section heading with id="episode-1". */
export function storyMdxComponents(trail: Trail | null, explorationTitles: Record<string, string> = {}) {
  const H2 = mdxComponents.h2;

  function TrailStep({ n }: { n: number | string }) {
    const step = trail?.steps.find((s) => s.n === Number(n));
    if (!trail || !step) return null;
    return (
      <StepCard
        step={step}
        trail={trail}
        variant={step.kind === "source" ? "margin" : "inline"}
        explorationTitles={explorationTitles}
      />
    );
  }

  return {
    ...mdxComponents,
    // The old <Step n="1">text</Step> (a numbered instruction) still works:
    // with children it's that; self-closing it's a trail step.
    Step: ({ n, children }: { n: number | string; children?: ReactNode }) =>
      children ? <InstructionStep n={n}>{children}</InstructionStep> : <TrailStep n={n} />,
    DeadEnd: TrailStep,
    Experiment: TrailStep,
    Insight: TrailStep,
    Episode: ({ n, children }: { n: number; children: ReactNode }) => (
      <H2 id={`episode-${n}`}>{children}</H2>
    ),
  };
}
