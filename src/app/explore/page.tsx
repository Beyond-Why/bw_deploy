import type { Metadata } from "next";
import { CardGrid, ExplorationCard } from "@/components/explore/ExplorationCard";
import { TopicFilterProvider, TopicPills, TopicScope } from "@/components/explore/TopicFilter";
import { topicFromParam } from "@/components/explore/topics";
import { getExplorations, getTopics, toExplorationCard } from "@/lib/loaders";
import { pageMetadata } from "@/lib/seo";
import styles from "./page.module.css";

export const metadata: Metadata = pageMetadata({
  title: "Explore",
  description: "Every exploration: a question followed through its sources, dead ends and experiments, as a story or as the trail itself.",
  path: "/explore",
});

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  const [explorations, topics] = await Promise.all([getExplorations(), getTopics()]);
  const cards = explorations.map((e) => toExplorationCard(e, topics));
  // Only topics that have something in them, in topics.json order.
  const used = topics.filter((t) => explorations.some((e) => e.meta.topic === t.slug)).map((t) => t.label);

  return (
    <TopicFilterProvider topics={used} initial={topicFromParam(topic, used)}>
      <div className={styles.page}>
        <header className={styles.header}>
          <h1 className={styles.h1}>Explore</h1>
          <p className={styles.lede}>
            Questions I followed until they opened new ones. Read each as a story, or walk the trail of sources, dead
            ends and experiments behind it.
          </p>
        </header>
        <TopicPills />
        <div className={styles.grid}>
          {cards.length === 0 ? (
            <p className={styles.empty}>Nothing here yet.</p>
          ) : (
            <CardGrid>
              {cards.map((c) => (
                <TopicScope key={c.slug} topic={c.topic} hasExperiment={(c.summary?.experiments ?? 0) > 0}>
                  <ExplorationCard data={c} headingLevel="h2" />
                </TopicScope>
              ))}
            </CardGrid>
          )}
        </div>
      </div>
    </TopicFilterProvider>
  );
}
