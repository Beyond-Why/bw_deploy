/* ──────────────────────────────────────────────────────────────
   Content route table for next.config.ts.

   Every content page renders inside the root loading.tsx Suspense
   boundary, so by the time a page calls notFound() the 200 shell has
   already been flushed: the visitor sees the right UI but the status
   code is lost. These config-level rules decide the status first:

   - Explorations and builds live at /<slug>. Any other single top-level
     name that isn't reserved (scripts/reserved-slugs.js), and unknown
     resource ids, are rewritten to a path with no route, which Next
     answers with a real 404.
   - Old URLs → 308: each exploration's `redirectFrom` (with its anchor),
     then /explore → /, /builds → /#builds, and /deep-dives/**,
     /builder-log/** and /insight-cards/** → / (there are no list pages:
     everything lives on the homepage). /explore/<slug> and
     /builds/<slug> → /<slug> are in src/middleware.ts, which can drop the
     old ?view=trail query (→ /<slug>#trail).

   Built from src/content at build time, so it mirrors exactly what was
   deployed. Drafts count as missing.
   ────────────────────────────────────────────────────────────── */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const matter = require("gray-matter");
const { reservedSlugs, SECTION_REDIRECTS } = require("./reserved-slugs");

const CONTENT_DIR = path.join(process.cwd(), "src", "content");

/** No route lives here, so a rewrite to it renders app/not-found.tsx with a
 *  404 status. Two segments: app/[slug] would answer a single one. */
const NOT_FOUND_PATH = "/_content-not-found/404";

/** File-convention routes nested under a content segment that must not be 404'd. */
const RESERVED_SEGMENTS = ["opengraph-image", "twitter-image"];

function listDirs(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

/** Drafts show on Vercel previews (VERCEL_ENV "preview"), never in production.
 *  Same rule as showDrafts() in src/lib/loaders/read.ts. */
const SHOW_DRAFTS = process.env.VERCEL_ENV === "preview";

/** Frontmatter of a real (non-placeholder) MDX file, or null; drafts count
 *  as missing unless this is a preview build. This table is never built in
 *  dev, so outside previews drafts always count as missing
 *  here — same as the loaders in src/lib/content.ts in production. */
function readEntry(filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).size === 0) return null;
  const { data } = matter(fs.readFileSync(filePath, "utf-8"));
  return data && data.title && (data.draft !== true || SHOW_DRAFTS) ? data : null;
}

/** Top-level files in public/ (served as /<name>). */
function publicFiles() {
  const dir = path.join(process.cwd(), "public");
  return fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name) : [];
}

const METADATA_FILE_RE = ["(?:robots|sitemap|manifest|favicon|icon\\d*|apple-icon\\d*|opengraph-image|twitter-image)\\.[a-z]+"];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * path-to-regexp segment matching anything except the given values. The
 * lookahead ends at "/" or end of path — a bare "$" would only exclude
 * known slugs when they're the last segment.
 */
function anythingBut(values) {
  const alternatives = values.map(escapeRegex).join("|");
  return alternatives ? `((?!(?:${alternatives})(?:/|$))[^/]+)` : "([^/]+)";
}

/** Same rule as src/lib/loaders/resourceId.ts (CLAUDE.md, "Content model"). */
function resourceId(key) {
  const i = key.indexOf(":");
  const prefix = key.slice(0, i);
  const rest = key.slice(i + 1);
  if (prefix === "youtube" || prefix === "isbn" || prefix === "note") return `${prefix}-${rest}`;
  if (prefix === "arxiv") return `arxiv-${rest.replace(/[/.]/g, "-")}`;
  const hash = crypto.createHash("sha1").update(key).digest("hex").slice(0, 10);
  return `${prefix === "doi" ? "doi" : "web"}-${hash}`;
}

function contentRoutes() {
  const notFound = [];
  const redirects = [];

  // ── v2: explorations, builds, resources ──
  const exploreDir = path.join(CONTENT_DIR, "explorations");
  const explorations = listDirs(exploreDir)
    .map((slug) => ({ slug, data: readEntry(path.join(exploreDir, slug, "index.mdx")) }))
    .filter((e) => e.data);
  const builds = listDirs(path.join(CONTENT_DIR, "builds")).filter((slug) =>
    readEntry(path.join(CONTENT_DIR, "builds", slug, "index.mdx"))
  );
  const resources = new Set();
  for (const { slug } of explorations) {
    const trailPath = path.join(exploreDir, slug, "trail.json");
    if (!fs.existsSync(trailPath)) continue;
    for (const r of JSON.parse(fs.readFileSync(trailPath, "utf-8")).resources || []) resources.add(resourceId(r.key));
  }

  const redirectFrom = explorations.flatMap(({ data }) => (Array.isArray(data.redirectFrom) ? data.redirectFrom.map(String) : []));
  const known = [...explorations.map((e) => e.slug), ...builds];
  const taken = [...known, ...reservedSlugs(redirectFrom)];
  notFound.push(`/:slug${anythingBut(taken).replace("[^/]+", "[^/.]+")}`);
  // A name with a dot is a file: only public/'s own and the metadata
  // routes (robots.txt, sitemap.xml, favicon.ico, apple-icon.png...).
  notFound.push(`/:slug((?!(?:${[...publicFiles().map(escapeRegex), ...METADATA_FILE_RE].join("|")})$)[^/]*\\.[^/]*)`);
  notFound.push(`/:slug${anythingBut(taken)}/:rest+`);
  for (const slug of known) notFound.push(`/${slug}/:rest${anythingBut(RESERVED_SEGMENTS)}`);
  notFound.push(`/resources`);
  notFound.push(`/resources/:id${anythingBut([...resources])}`);
  notFound.push(`/resources/:id/:rest+`);

  // ── Old URLs (308). An exploration's redirectFrom wins; anything else
  //    under a retired section goes to its new home. ──
  for (const { slug, data } of explorations) {
    for (const from of Array.isArray(data.redirectFrom) ? data.redirectFrom : []) {
      const [source, anchor] = String(from).split("#");
      redirects.push({ source, destination: `/${slug}${anchor ? `#${anchor}` : ""}`, permanent: true });
    }
  }
  // Everything lives on the homepage: the old list pages go there too.
  redirects.push(...SECTION_REDIRECTS);

  return {
    redirects,
    notFoundRewrites: notFound.map((source) => ({ source, destination: NOT_FOUND_PATH })),
  };
}

module.exports = { contentRoutes, NOT_FOUND_PATH };
