import type { Metadata } from "next";
import { Icon } from "@/components/icons/Icon";
import { CompactList } from "@/components/panel/ExplorePane";
import { EmptyState } from "@/components/profile/EmptyState";
import { getCurrentUser } from "@/lib/auth/getUser";
import { getProfileByUsername } from "@/lib/profile";
import { getSavedItems } from "@/lib/profileLibrary";
import styles from "./layout.module.css";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  return { title: profile ? `${profile.displayName || profile.username} · Saved` : "Profile not found" };
}

/** Saved: the explorations and builds the reader bookmarked (private). */
export default async function SavedPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  const user = await getCurrentUser();
  if (!profile || user?.id !== profile.id) {
    return <p className={styles.private}>Saved explorations are private.</p>;
  }
  let items: Awaited<ReturnType<typeof getSavedItems>> = [];
  try {
    items = await getSavedItems(profile.id);
  } catch (err) {
    console.warn("Profile: saved items unavailable:", err instanceof Error ? err.message : err);
  }
  if (!items.length) {
    return (
      <EmptyState
        icon={<Icon name="act-save" size={28} />}
        message="Nothing saved yet."
        subMessage="Save an exploration or a build and it waits here."
        ctaLabel="Find something to read"
        ctaHref="/"
      />
    );
  }
  return (
    <section aria-labelledby="saved-heading" className={styles.section}>
      <h2 id="saved-heading" className={styles.heading}>
        Saved
      </h2>
      <CompactList items={items} />
    </section>
  );
}
