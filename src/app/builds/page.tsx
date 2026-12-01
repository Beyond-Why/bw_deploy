import type { Metadata } from "next";
import { BuildBanner } from "@/components/build/BuildBanner";
import { getBuilds, getExplorations, getTopics, toBuildData } from "@/lib/loaders";
import { pageMetadata } from "@/lib/seo";
import styles from "./page.module.css";

export const metadata: Metadata = pageMetadata({
  title: "Builds",
  description: "Things I'm building, logged as they happen: what I expected, what happened, and what broke.",
  path: "/builds",
});

export default async function BuildsPage() {
  const [builds, explorations, topics] = await Promise.all([getBuilds(), getExplorations(), getTopics()]);
  // Newest first: the highest build number.
  const ordered = [...builds].sort((a, b) => b.meta.number - a.meta.number);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.h1}>Builds</h1>
        <p className={styles.lede}>
          Things I&apos;m building, logged as they happen: what I expected, what happened, and what broke.
        </p>
      </header>
      {ordered.length === 0 ? (
        <p className={styles.empty}>The first build is on its way.</p>
      ) : (
        ordered.map((b) => <BuildBanner key={b.meta.slug} build={toBuildData(b, { explorations, topics })} />)
      )}
    </div>
  );
}
