import fs from "fs/promises";
import path from "path";
import matter from "gray-matter";
import type { MotifName, Tone } from "@/lib/explore";
import type { CardArt, Video } from "./types";

export const CONTENT_DIR = path.join(process.cwd(), "src", "content");

export async function readText(file: string): Promise<string | null> {
  try {
    return await fs.readFile(file, "utf-8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

export async function listDir(dir: string, kind: "dirs" | "files"): Promise<string[]> {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries
      .filter((e) => (kind === "dirs" ? e.isDirectory() : e.isFile()))
      .map((e) => e.name)
      .sort();
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
}

export type Frontmatter = Record<string, unknown>;

export async function readMatter(file: string): Promise<{ data: Frontmatter; content: string } | null> {
  const raw = await readText(file);
  if (raw === null) return null;
  const { data, content } = matter(raw);
  return { data, content };
}

/** Drafts show in dev and on Vercel preview deployments; production never
 *  shows them. Same rule in scripts/content-routes.js. */
export function showDrafts(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV === "preview";
}

export function isHiddenDraft(data: Frontmatter): boolean {
  return data.draft === true && !showDrafts();
}

// The readers below trust scripts/validate-content.js (it fails the build)
// but still throw a readable error in dev, where validation doesn't run.

export function req(data: Frontmatter, key: string, file: string): string {
  const v = data[key];
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "number") return String(v);
  if (typeof v !== "string" || v.trim() === "") throw new Error(`Missing "${key}" in ${path.relative(process.cwd(), file)}`);
  return v.trim();
}

export function opt(data: Frontmatter, key: string): string | null {
  const v = data[key];
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "number") return String(v);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
}

/** gray-matter turns unquoted YYYY-MM-DD into a Date; this turns it back. */
export function day(v: unknown): string {
  return v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
}

export function strings(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

/** Story length: about 200 words a minute, ignoring MDX imports, tags and code. */
export function readingMinutes(mdx: string): number {
  const text = mdx
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^\s*(import|export)\s.*$/gm, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\{[^}]*\}/g, " ");
  const words = text.match(/[\p{L}\p{N}'’]+/gu)?.length ?? 0;
  return Math.max(1, Math.ceil(words / 200));
}

export const MOTIFS: MotifName[] = ["path", "orbit", "arm", "swarm", "field", "fork", "spin", "level", "wave", "latch"];
export const TONES: Tone[] = ["peri", "sand", "sage", "clay"];

/** FNV-1a: a stable 32-bit hash, so the fallback art never changes between builds. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A media path from frontmatter: absolute ("/…") as is, a bare file name
 *  inside public/<mediaDir>/<slug>/. */
export function mediaPath(value: string | null, slug: string, mediaDir?: string): string | null {
  if (!value || value.startsWith("/") || !mediaDir) return value;
  return `/${mediaDir}/${slug}/${value}`;
}

export function cardArt(slug: string, data: Frontmatter, mediaDir?: string): CardArt {
  const h = hash(slug);
  const motif = MOTIFS.includes(data.motif as MotifName) ? (data.motif as MotifName) : MOTIFS[h % MOTIFS.length];
  const tone = TONES.includes(data.tone as Tone) ? (data.tone as Tone) : TONES[(h >>> 8) % TONES.length];
  return { thumbnail: mediaPath(opt(data, "thumbnail"), slug, mediaDir), thumbnailAlt: opt(data, "thumbnailAlt"), motif, tone };
}

/** A YouTube URL (watch, youtu.be, Shorts, embed) or a file path. */
export function parseVideo(v: string, seconds: unknown): Video {
  const s = typeof seconds === "number" && seconds > 0 ? Math.round(seconds) : null;
  const yt = youtubeId(v);
  if (yt) return { kind: "youtube", ...yt, url: v, seconds: s };
  return { kind: "file", src: v, seconds: s };
}

export function youtubeId(v: string): { id: string; short: boolean } | null {
  let u: URL;
  try {
    u = new URL(v);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www|m)\./, "");
  if (host === "youtu.be") return { id: u.pathname.slice(1, 12), short: false };
  if (host !== "youtube.com") return null;
  const m = /^\/(shorts|embed|live)\/([\w-]{11})/.exec(u.pathname);
  if (m) return { id: m[2], short: m[1] === "shorts" };
  const id = u.searchParams.get("v");
  return id ? { id: id.slice(0, 11), short: false } : null;
}
