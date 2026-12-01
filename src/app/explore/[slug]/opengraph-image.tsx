import { notFound } from "next/navigation";
import { getExploration, getTopics, topicLabel } from "@/lib/loaders";
import { ogImageMetadata, renderOgImage } from "@/lib/og";

type Params = Promise<{ slug: string }>;

async function load(params: Params) {
  const { slug } = await params;
  const [e, topics] = await Promise.all([getExploration(slug), getTopics()]);
  if (!e) notFound();
  // No share image for drafts, even on previews.
  return e.meta.draft ? null : { meta: e.meta, topic: topicLabel(topics, e.meta.topic) };
}

export async function generateImageMetadata({ params }: { params: Params }) {
  const loaded = await load(params);
  if (!loaded) return [];
  const { meta, topic } = loaded;
  return ogImageMetadata({ title: meta.title, kind: "Exploration", context: topic, thumbnailAlt: meta.thumbnailAlt ?? undefined });
}

export default async function Image({ params }: { params: Params }) {
  const loaded = await load(params);
  if (!loaded) notFound();
  const { meta, topic } = loaded;
  return renderOgImage({ kind: "Exploration", title: meta.title, context: topic, thumbnail: meta.thumbnail ?? undefined });
}
