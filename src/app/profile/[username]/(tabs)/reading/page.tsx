import type { Metadata } from "next";
import { Icon } from "@/components/icons/Icon";
import { CompactList } from "@/components/panel/ExplorePane";
import { EmptyState } from "@/components/profile/EmptyState";
import { getCurrentUser } from "@/lib/auth/getUser";
import { getProfileByUsername } from "@/lib/profile";
import { getReadingItems } from "@/lib/profileLibrary";
import styles from "../layout.module.css";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  return { title: profile ? `${profile.displayName || profile.username} · Reading` : "Profile not found" };
}

/** Reading: what the reader has started, with how far they got (private). */
export default async function ReadingPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  const user = await getCurrentUser();
  if (!profile || user?.id !== profile.id) {
    return <p className={styles.private}>Reading history is private.</p>;
  }
  let items: Awaited<ReturnType<typeof getReadingItems>> = [];
  try {
    items = await getReadingItems(profile.id);
  } catch (err) {
    console.warn("Profile: saved items unavailable:", err instanceof Error ? err.message : err);
  }
  if (!items.length) {
    return (
      <EmptyState
        icon={<Icon name="act-story" size={28} />}
        message="Nothing started yet."
        subMessage="Explorations you begin reading show up here, with how far you got."
        ctaLabel="Find something to read"
        ctaHref="/"
      />
    );
  }
  return (
    <section aria-labelledby="reading-heading" className={styles.section}>
      <h2 id="reading-heading" className={styles.heading}>
        Reading
      </h2>
      <CompactList items={items} />
    </section>
  );
}
