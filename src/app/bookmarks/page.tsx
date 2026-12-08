import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/getUser";
import { getProfileById } from "@/lib/profile";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { robots: NOINDEX };

/**
 * Saved items live on the profile's Saved tab
 * (/profile/[username]) rather than as a separate page — this
 * route exists only so old /bookmarks links (e.g. the header menu
 * before this redesign) keep working, by forwarding to it.
 */
export default async function BookmarksRedirectPage() {
  const user = await getCurrentUser();
  const profile = user ? await getProfileById(user.id) : null;

  if (profile) {
    redirect(`/profile/${profile.username}`);
  }

  redirect("/signin?next=%2Fbookmarks");
}
