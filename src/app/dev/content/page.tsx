import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuildBanner } from "@/components/build/BuildBanner";
import { ExperimentCard, ExperimentRow } from "@/components/explore/ExperimentCard";
import { CardGrid, ExplorationCard } from "@/components/explore/ExplorationCard";
import { QuickQuestions } from "@/components/explore/QuickQuestions";
import { SourceCard, SourceRow } from "@/components/explore/SourceCard";
import { EdgeOfMap } from "@/components/home/EdgeOfMap";
import {
  getBuild,
  getBuilds,
  getExperiments,
  getExploration,
  getExplorations,
  getOpenThreads,
  getQuestions,
  getResource,
  getResources,
  getTopics,
  toBuildData,
  toExperimentCard,
  toExplorationCard,
  toOpenThread,
  toQuickQuestions,
  toSourceCard,
} from "@/lib/loaders";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Content model (dev)",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** Long MDX bodies are cut so the page stays readable. */
function trimSources(value: unknown): unknown {
  return JSON.parse(
    JSON.stringify(value, (k, v) => (k === "source" && typeof v === "string" && v.length > 240 ? `${v.slice(0, 240)}… (${v.length} chars)` : v)),
  );
}

function Dump({ name, value }: { name: string; value: unknown }) {
  const count = Array.isArray(value) ? ` (${value.length})` : value === null ? " (null)" : "";
  return (
    <details className={styles.dump} open>
      <summary>
        <code>{name}</code>
        {count}
      </summary>
      <pre>{JSON.stringify(trimSources(value), null, 2)}</pre>
    </details>
  );
}

export default async function ContentPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const [topics, explorations, builds, questions, resources, experiments, threads] = await Promise.all([
    getTopics(),
    getExplorations(),
    getBuilds(),
    getQuestions(),
    getResources(),
    getExperiments(),
    getOpenThreads(),
  ]);
  const firstExploration = explorations[0] ? await getExploration(explorations[0].meta.slug) : null;
  const firstBuild = builds[0] ? await getBuild(builds[0].meta.slug) : null;
  const firstResource = resources[0] ? await getResource(resources[0].id) : null;

  return (
    <div className={styles.page}>
      <h1 className={styles.h1}>Content model</h1>
      <p className={styles.note}>
        Dev only. Everything the loaders in <code>src/lib/loaders/</code> return, then the same data through the
        adapters into the UI kit components. Drafts show here; production leaves them out.
      </p>

      <h2 className={styles.h2}>Loaders</h2>
      <Dump name="getTopics()" value={topics} />
      <Dump name="getExplorations()" value={explorations} />
      <Dump name={`getExploration("${explorations[0]?.meta.slug ?? ""}")`} value={firstExploration} />
      <Dump name="getBuilds()" value={builds} />
      <Dump name={`getBuild("${builds[0]?.meta.slug ?? ""}")`} value={firstBuild} />
      <Dump name="getQuestions()" value={questions} />
      <Dump name="getResources()" value={resources} />
      <Dump name={`getResource("${resources[0]?.id ?? ""}")`} value={firstResource} />
      <Dump name="getExperiments()" value={experiments} />
      <Dump name="getOpenThreads()" value={threads} />

      <h2 className={styles.h2}>Through the adapters</h2>
      <h3 className={styles.h3}>ExplorationCard</h3>
      <CardGrid>
        {explorations.map((e) => (
          <ExplorationCard key={e.meta.slug} data={toExplorationCard(e, topics)} />
        ))}
      </CardGrid>

      <h3 className={styles.h3}>QuickQuestions</h3>
      <div className={styles.narrow}>
        <QuickQuestions items={toQuickQuestions(questions, { explorations, builds })} />
      </div>

      <h3 className={styles.h3}>ExperimentCard</h3>
      <ExperimentRow>
        {experiments.map((x) => (
          <ExperimentCard key={x.key} data={toExperimentCard(x)} />
        ))}
      </ExperimentRow>

      <h3 className={styles.h3}>SourceCard (only those used in 2+ trails render)</h3>
      <SourceRow>
        {resources.map((r) => (
          <SourceCard key={r.id} data={toSourceCard(r)} />
        ))}
      </SourceRow>

      <h3 className={styles.h3}>EdgeOfMap</h3>
      <EdgeOfMap threads={threads.map(toOpenThread)} />

      <h3 className={styles.h3}>BuildBanner</h3>
      {builds.map((b) => (
        <BuildBanner key={b.meta.slug} build={toBuildData(b, { explorations, topics })} />
      ))}
    </div>
  );
}
