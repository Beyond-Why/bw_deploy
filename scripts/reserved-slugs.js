/* ──────────────────────────────────────────────────────────────
   Explorations and builds both live at /<slug>, so a slug may not be a
   name the site already uses at the top level. The reserved list is:
   - every top-level route segment in src/app (folders, plus the metadata
     files robots, sitemap, opengraph-image, twitter-image, icon, …);
   - the first segment of every redirect source in next.config (the old
     sections below, and each exploration's redirectFrom);
   - every top-level entry in public/ (media folders such as /builds/…);
   - Next's _next and Vercel's _vercel (analytics, the toolbar).
   Used by scripts/validate-content.js and scripts/content-routes.js.
   ────────────────────────────────────────────────────────────── */

const fs = require("fs");
const path = require("path");

/** Old sections that redirect (308) to their new home. */
const SECTION_REDIRECTS = [
  { source: "/explore", destination: "/", permanent: true },
  { source: "/builds", destination: "/#builds", permanent: true },
  { source: "/deep-dives/:path*", destination: "/", permanent: true },
  { source: "/builder-log/:path*", destination: "/", permanent: true },
  { source: "/insight-cards/:path*", destination: "/", permanent: true },
];

/** File conventions that become top-level URLs. */
const METADATA_FILES = ["robots", "sitemap", "manifest", "opengraph-image", "twitter-image", "icon", "apple-icon", "favicon"];

const firstSegment = (source) => source.split("/")[1]?.split(/[:?#]/)[0] || null;

/** @param {string[]} redirectSources extra redirect sources (e.g. redirectFrom). */
function reservedSlugs(redirectSources = []) {
  const out = new Set(["_next", "_vercel"]);
  const appDir = path.join(process.cwd(), "src", "app");
  for (const e of fs.readdirSync(appDir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (!/^[[(@_]/.test(e.name)) out.add(e.name);
    } else {
      const base = e.name.replace(/\.[^.]+$/, "");
      if (METADATA_FILES.includes(base)) out.add(base);
    }
  }
  for (const r of [...SECTION_REDIRECTS.map((r) => r.source), ...redirectSources]) {
    const s = firstSegment(r);
    if (s) out.add(s);
  }
  const publicDir = path.join(process.cwd(), "public");
  if (fs.existsSync(publicDir)) for (const e of fs.readdirSync(publicDir)) out.add(e.replace(/\.[^.]+$/, ""));
  return [...out].sort();
}

module.exports = { reservedSlugs, SECTION_REDIRECTS };
