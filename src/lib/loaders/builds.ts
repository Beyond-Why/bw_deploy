import path from "path";
import { cache } from "react";
import { CONTENT_DIR, cardArt, day, highlight, isHiddenDraft, listDir, opt, parseVideo, readMatter, req, strings } from "./read";
import type { Build, BuildLogMeta, BuildMeta, BuildEntry, BuildStatus, KitStatus } from "./types";

const DIR = path.join(CONTENT_DIR, "builds");
const LOG_FILE = /^(\d+)-[a-z0-9-]+\.mdx$/;

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function records(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v) ? v.map(asRecord) : [];
}

async function loadLogs(build: string): Promise<{ meta: BuildLogMeta; source: string }[]> {
  const dir = path.join(DIR, build, "logs");
  const logs = await Promise.all(
    (await listDir(dir, "files"))
      .filter((f) => LOG_FILE.test(f))
      .map(async (f) => {
        const file = path.join(dir, f);
        const parsed = await readMatter(file);
        if (!parsed || isHiddenDraft(parsed.data)) return null;
        const { data, content } = parsed;
        const video = opt(data, "video");
        const meta: BuildLogMeta = {
          id: req(data, "id", file),
          build,
          n: Number(LOG_FILE.exec(f)![1]),
          slug: f.replace(/\.mdx$/, ""),
          title: req(data, "title", file),
          date: req(data, "date", file),
          expected: req(data, "expected", file),
          happened: req(data, "happened", file),
          broke: opt(data, "broke"),
          highlight: highlight(data.highlight),
          video: video ? parseVideo(video) : null,
          explorations: strings(data.explorations),
          draft: data.draft === true,
        };
        return { meta, source: content };
      }),
  );
  return logs
    .filter((l): l is NonNullable<typeof l> => l !== null)
    .sort((a, b) => b.meta.date.localeCompare(a.meta.date) || b.meta.n - a.meta.n);
}

async function load(slug: string): Promise<Build | null> {
  const file = path.join(DIR, slug, "index.mdx");
  const parsed = await readMatter(file);
  if (!parsed || isHiddenDraft(parsed.data)) return null;
  const { data, content } = parsed;
  const kit = asRecord(data.kit);

  const meta: BuildMeta = {
    id: req(data, "id", file),
    slug,
    number: Number(req(data, "number", file)),
    title: req(data, "title", file),
    topic: req(data, "topic", file),
    status: req(data, "status", file) as BuildStatus,
    description: req(data, "description", file),
    started: req(data, "started", file),
    milestones: records(data.milestones)
      .map((m) => ({
        title: String(m.title),
        date: day(m.date),
        done: m.done === true,
        highlight: highlight(m.highlight),
      }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    explorations: strings(data.explorations),
    kit: { status: (kit.status as KitStatus) ?? "none", url: typeof kit.url === "string" ? kit.url : null },
    parts: records(data.parts).map((p) => ({
      name: String(p.name),
      qty: Number(p.qty ?? 1),
      note: typeof p.note === "string" ? p.note : null,
      url: typeof p.url === "string" ? p.url : null,
    })),
    files: records(data.files).map((f) => ({ label: String(f.label), href: String(f.href) })),
    draft: data.draft === true,
    ...cardArt(slug, data),
  };

  return { meta, source: content, logs: await loadLogs(slug) };
}

const loadAll = cache(async (): Promise<Build[]> => {
  const all = await Promise.all((await listDir(DIR, "dirs")).map(load));
  return all.filter((b): b is Build => b !== null).sort((a, b) => a.meta.number - b.meta.number);
});

/** Every build by number, with its log frontmatter (newest first), no MDX. */
export async function getBuilds(): Promise<BuildEntry[]> {
  return (await loadAll()).map(({ meta, logs }) => ({ meta, logs: logs.map((l) => l.meta) }));
}

/** Meta, MDX source and logs (newest first, each with its MDX). */
export async function getBuild(slug: string): Promise<Build | null> {
  return (await loadAll()).find((b) => b.meta.slug === slug) ?? null;
}
