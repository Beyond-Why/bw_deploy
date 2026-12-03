import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBuild, getExploration } from "@/lib/loaders";
import { BuildPage, buildMetadata } from "./BuildPage";
import { ExplorationPage, explorationMetadata } from "./ExplorationPage";

/** Explorations and builds both live at /<slug>; validation keeps their
 *  slugs apart and off reserved names (scripts/reserved-slugs.js). */
interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ view?: string; resume?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (await getExploration(slug)) return explorationMetadata(slug);
  if (await getBuild(slug)) return buildMetadata(slug);
  notFound();
}

export default async function ContentPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { view, resume } = await searchParams;
  if (await getExploration(slug)) return <ExplorationPage slug={slug} view={view} resume={resume} />;
  if (await getBuild(slug)) return <BuildPage slug={slug} resume={resume} />;
  notFound();
}
