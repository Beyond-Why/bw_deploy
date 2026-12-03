import { notFound } from "next/navigation";
import { getBuild, getExploration, getTopics, topicLabel } from "@/lib/loaders";
import { ogImageMetadata, renderOgImage } from "@/lib/og";

type Params = Promise<{ slug: string }>;

/** The share card for /<slug>: an exploration or a build. */
async function load(params: Params) {
  const { slug } = await params;
  const [e, b, topics] = await Promise.all([getExploration(slug), getBuild(slug), getTopics()]);
  const entry = e ?? b;
  if (!entry) notFound();
  // No share image for drafts, even on previews.
  if (entry.meta.draft) return null;
  return { meta: entry.meta, kind: e ? "Exploration" : "Build", topic: topicLabel(topics, entry.meta.topic) };
}

export async function generateImageMetadata({ params }: { params: Params }) {
  const loaded = await load(params);
  if (!loaded) return [];
  const { meta, kind, topic } = loaded;
  return ogImageMetadata({ title: meta.title, kind, context: topic, thumbnailAlt: meta.thumbnailAlt ?? undefined });
}

export default async function Image({ params }: { params: Params }) {
  const loaded = await load(params);
  if (!loaded) notFound();
  const { meta, kind, topic } = loaded;
  return renderOgImage({ kind, title: meta.title, context: topic, thumbnail: meta.thumbnail ?? undefined });
}
