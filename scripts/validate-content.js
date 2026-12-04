/* ──────────────────────────────────────────────────────────────
   Content validation. Errors fail `next build`.

   1. Identity: every content entity carries a permanent `id` (UUID) in
      its frontmatter, unique across all content types. Database
      engagement records reference this id, never the slug.
   2. v2 content (explorations, builds, build logs, quick questions,
      topics): required fields, enums, dates, trail.json shape, and every
      cross-reference. Frontmatter is documented in CLAUDE.md
      ("Content model"); the enums below mirror src/lib/explore.ts,
      src/lib/build.ts and src/lib/trail.ts.

   Run standalone: node scripts/validate-content.js
   Also invoked from next.config.ts during `next build`.
   ────────────────────────────────────────────────────────────── */

const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");
const { trailFromLogFile } = require("./log-to-trail");
const { reservedSlugs } = require("./reserved-slugs");
const { BUILD_COLOR_NAMES, resolveBuildColor, worstTextContrast } = require("../src/lib/build-colors");

const DEFAULT_CONTENT_DIR = path.join(process.cwd(), "src", "content");
/** Set per run: validateContent({ contentDir }) checks a fixture instead. */
let CONTENT_DIR = DEFAULT_CONTENT_DIR;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const MOTIFS = ["path", "orbit", "arm", "swarm", "field", "fork", "spin", "level", "wave", "latch"];
const TONES = ["peri", "sand", "sage", "clay"];
const BUILD_STATUS = ["active", "paused", "shipped", "planned"];
const LINK_TYPES = ["exploration", "build", "step"];
const STEP_KINDS = ["question", "source", "deadEnd", "insight", "experiment", "now", "openThread"];
const LINK_LABELS = ["led me to", "went deeper", "contradicted", "tested in", "so I think", "opened", "reframed"];
const REF_PREFIXES = ["youtube", "url", "isbn", "doi", "arxiv", "note"];
const SOURCE_TYPES = ["video", "article", "book", "paper", "podcast", "conversation", "tool", "course", "datasheet"];
const LOG_FILE = /^(\d{2,})-[a-z0-9]+(?:-[a-z0-9]+)*\.mdx$/;

function listDirs(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

function listFiles(dir, re) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && re.test(e.name))
    .map((e) => e.name)
    .sort();
}

/**
 * Legacy MDX entities (Deep Dives, Builder Logs, Insight Cards). Zero-byte
 * placeholder files are skipped: they aren't a content entity yet.
 */
function collectLegacyFiles() {
  const files = [];

  for (const type of ["deep-dives", "builder-log"]) {
    const typeDir = path.join(CONTENT_DIR, type);
    for (const seriesSlug of listDirs(typeDir)) {
      const seriesDir = path.join(typeDir, seriesSlug);
      const indexPath = path.join(seriesDir, "index.mdx");
      if (fs.existsSync(indexPath)) files.push(indexPath);
      for (const entry of fs.readdirSync(seriesDir)) {
        if (entry.startsWith("episode_") && entry.endsWith(".mdx")) {
          files.push(path.join(seriesDir, entry));
        }
      }
    }
  }

  const insightDir = path.join(CONTENT_DIR, "insight-cards");
  for (const collectionSlug of listDirs(insightDir)) {
    const collectionDir = path.join(insightDir, collectionSlug);
    const indexPath = path.join(collectionDir, "index.mdx");
    if (fs.existsSync(indexPath)) files.push(indexPath);
    for (const entry of fs.readdirSync(collectionDir)) {
      if (entry.startsWith("card_") && entry.endsWith(".mdx")) {
        files.push(path.join(collectionDir, entry));
      }
    }
  }

  return files.filter((filePath) => fs.statSync(filePath).size > 0);
}

/** Width and height from a PNG, JPEG or WebP header (validation is
 *  synchronous, so no sharp here); null for anything else. */
function imageSize(file) {
  const b = fs.readFileSync(file);
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const marker = b[i + 1];
      const len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
      }
      i += 2 + len;
    }
    return null;
  }
  if (b.length > 30 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const kind = b.toString("ascii", 12, 16);
    if (kind === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (kind === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (kind === "VP8L") {
      const bits = b.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
  }
  return null;
}

function validateContent({ contentDir = DEFAULT_CONTENT_DIR } = {}) {
  CONTENT_DIR = contentDir;
  const errors = [];
  const warnings = [];
  const idToFiles = new Map();
  let fileCount = 0;

  const rel = (p) => path.relative(process.cwd(), p);

  function readFrontmatter(filePath) {
    fileCount++;
    let parsed;
    try {
      parsed = matter(fs.readFileSync(filePath, "utf-8"));
    } catch (e) {
      errors.push(`Can't parse frontmatter (${e.message.split("\n")[0]}): ${rel(filePath)}`);
      return null;
    }
    // YAML turns 2026-11-31 into a Date that rolls over to 1 Dec, so
    // impossible dates are caught in the raw text.
    for (const m of (parsed.matter || "").matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) {
      if (!isDay(m[0])) errors.push(`"${m[0]}" isn't a real date: ${rel(filePath)}`);
    }
    return parsed;
  }

  function checkId(data, filePath) {
    const id = data.id;
    if (!id || typeof id !== "string" || id.trim() === "") {
      errors.push(`Missing "id" in frontmatter: ${rel(filePath)}`);
      return;
    }
    if (!UUID_RE.test(id)) {
      errors.push(`Invalid UUID for "id" (${id}) in: ${rel(filePath)}`);
      return;
    }
    if (!idToFiles.has(id)) idToFiles.set(id, []);
    idToFiles.get(id).push(rel(filePath));
  }

  /* ── Field helpers: each pushes an error naming the file and field. ── */
  const isDay = (v) => {
    if (v instanceof Date) return !isNaN(v.getTime());
    if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    const d = new Date(`${v}T00:00:00Z`);
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  };
  const dayString = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v));
  const where = (filePath, field) => `"${field}" in ${rel(filePath)}`;

  function reqString(data, field, filePath) {
    const v = data[field];
    if (typeof v !== "string" || v.trim() === "") {
      errors.push(`Missing or empty ${where(filePath, field)}`);
      return false;
    }
    return true;
  }
  function optString(data, field, filePath) {
    if (data[field] !== undefined && (typeof data[field] !== "string" || data[field].trim() === "")) {
      errors.push(`${where(filePath, field)} must be a non-empty string`);
    }
  }
  function reqDay(data, field, filePath) {
    if (data[field] === undefined) errors.push(`Missing ${where(filePath, field)}`);
    else if (!isDay(data[field])) errors.push(`${where(filePath, field)} must be a real date, YYYY-MM-DD (got "${dayString(data[field])}")`);
  }
  function optDay(data, field, filePath) {
    if (data[field] !== undefined) reqDay(data, field, filePath);
  }
  function oneOf(value, allowed, label) {
    if (!allowed.includes(value)) errors.push(`${label} must be one of ${allowed.join(" | ")} (got "${value}")`);
  }
  function optOneOf(data, field, allowed, filePath) {
    if (data[field] !== undefined) oneOf(data[field], allowed, where(filePath, field));
  }
  function optBool(data, field, filePath) {
    if (data[field] !== undefined && typeof data[field] !== "boolean") errors.push(`${where(filePath, field)} must be true or false`);
  }
  function stringList(data, field, filePath, { required = false } = {}) {
    const v = data[field];
    if (v === undefined) {
      if (required) errors.push(`Missing ${where(filePath, field)} (a list)`);
      return [];
    }
    if (!Array.isArray(v) || v.some((x) => typeof x !== "string" || x.trim() === "")) {
      errors.push(`${where(filePath, field)} must be a list of strings`);
      return [];
    }
    return v;
  }
  function cardArt(data, filePath) {
    optString(data, "thumbnail", filePath);
    optString(data, "thumbnailAlt", filePath);
    optOneOf(data, "motif", MOTIFS, filePath);
    optOneOf(data, "tone", TONES, filePath);
  }

  /* ── 1. Legacy content: identity only, as before. ── */
  for (const filePath of collectLegacyFiles()) {
    const parsed = readFrontmatter(filePath);
    if (!parsed) continue;
    const { data } = parsed;
    checkId(data, filePath);
    // A Builder Log's file name is its day (episode_40.mdx = day 40), and
    // the frontmatter episode number must say the same.
    const dayMatch = /builder-log[\\/][^\\/]+[\\/]episode_(\d+)\.mdx$/.exec(filePath);
    if (dayMatch && Number(data.episode) !== Number(dayMatch[1])) {
      errors.push(
        `Builder Log "episode" (${data.episode}) must match its file's day (${dayMatch[1]}): ${rel(filePath)}`
      );
    }
  }

  /* ── 2. Topics ── */
  const topicsPath = path.join(CONTENT_DIR, "topics.json");
  const topics = new Set();
  if (fs.existsSync(topicsPath)) {
    try {
      const list = JSON.parse(fs.readFileSync(topicsPath, "utf-8"));
      if (!Array.isArray(list)) throw new Error("expected a list");
      for (const t of list) {
        if (!t || typeof t.slug !== "string" || typeof t.label !== "string" || typeof t.trailHeading !== "string") {
          errors.push(`Each topic needs "slug", "label" and "trailHeading": ${rel(topicsPath)}`);
        } else if (topics.has(t.slug)) {
          errors.push(`Duplicate topic "${t.slug}": ${rel(topicsPath)}`);
        } else topics.add(t.slug);
      }
    } catch (e) {
      errors.push(`Can't read ${rel(topicsPath)}: ${e.message}`);
    }
  }
  /** `thumbnail:` and `hero:` (a file in public/explorations/<slug>/, or a
   *  path from public/) must exist. The thumbnail must be 16:9 (a warning
   *  under 1280×720); the hero is cropped to fit wherever it shows.
   *  `tint:` is a #rrggbb colour. */
  function explorationImages(data, slug, filePath) {
    for (const field of ["thumbnail", "hero"]) {
      const value = data[field];
      if (value == null) continue;
      if (typeof value !== "string" || !value.trim()) {
        errors.push(`${where(filePath, field)} must be a file name or a path`);
        continue;
      }
      const src = value.startsWith("/") ? value : `/explorations/${slug}/${value}`;
      const file = path.join(process.cwd(), "public", src);
      if (!fs.existsSync(file)) {
        errors.push(`${where(filePath, field)}: public${src} doesn't exist`);
        continue;
      }
      const size = imageSize(file);
      if (!size) {
        errors.push(`${where(filePath, field)}: public${src} must be a PNG, JPEG or WebP`);
        continue;
      }
      if (field === "hero") continue;
      if (Math.abs(size.width / size.height - 16 / 9) > 0.01) {
        errors.push(`${where(filePath, field)}: public${src} is ${size.width}×${size.height}; it must be 16:9`);
      } else if (size.width < 1280) {
        warnings.push(`${where(filePath, field)}: public${src} is ${size.width}×${size.height}; 1280×720 or larger looks sharper`);
      }
    }
    const focusPart = "(?:\\d{1,3}(?:\\.\\d+)?%|left|center|right|top|bottom)";
    if (data.heroFocus != null && !new RegExp(`^${focusPart}(?: ${focusPart})?$`).test(String(data.heroFocus))) {
      errors.push(`${where(filePath, "heroFocus")} must be a position like "50% 30%" or "center top"`);
    }
    if (data.tint != null && !/^#[0-9a-f]{6}$/i.test(String(data.tint))) {
      errors.push(`${where(filePath, "tint")} must be a colour like "#1b2433"`);
    }
    if (data.heroAlt != null && typeof data.heroAlt !== "string") errors.push(`${where(filePath, "heroAlt")} must be text`);
  }

  function checkTopic(data, filePath) {
    if (!reqString(data, "topic", filePath)) return;
    if (!topics.has(data.topic)) errors.push(`Unknown topic "${data.topic}" in ${rel(filePath)} (see src/content/topics.json)`);
  }

  /* ── 3. Explorations ── */
  // slug → { draft, steps: Set<number> | null }
  const explorations = new Map();
  const redirectSources = []; // every redirectFrom, for the reserved list
  // resource key → true, from every trail (build log refs may point at them)
  const resourceKeys = new Set();
  const explorationsDir = path.join(CONTENT_DIR, "explorations");
  for (const slug of listDirs(explorationsDir)) {
    const dir = path.join(explorationsDir, slug);
    const indexPath = path.join(dir, "index.mdx");
    if (!fs.existsSync(indexPath)) {
      errors.push(`Missing index.mdx in ${rel(dir)}`);
      continue;
    }
    const parsed = readFrontmatter(indexPath);
    if (!parsed) continue;
    const { data } = parsed;
    checkId(data, indexPath);
    reqString(data, "title", indexPath);
    checkTopic(data, indexPath);
    reqString(data, "teaser", indexPath);
    reqDay(data, "published", indexPath);
    optDay(data, "updated", indexPath);
    optString(data, "description", indexPath);
    optString(data, "seoTitle", indexPath);
    optString(data, "trailHeading", indexPath);
    optBool(data, "draft", indexPath);
    cardArt(data, indexPath);
    explorationImages(data, slug, indexPath);
    stringList(data, "keywords", indexPath);
    for (const from of stringList(data, "redirectFrom", indexPath)) {
      redirectSources.push(from);
      if (!from.startsWith("/")) errors.push(`"redirectFrom" paths must start with "/" (got "${from}") in ${rel(indexPath)}`);
    }

    if (/<Step\s+n=[^>]*\/>/.test(parsed.content)) {
      errors.push(`${rel(indexPath)}: a trail step is <TrailStep n={…} />; <Step n="1">…</Step> is the numbered instruction`);
    }

    const entry = { draft: data.draft === true, steps: null };
    explorations.set(slug, entry);

    const trailPath = path.join(dir, "trail.json");
    if (!fs.existsSync(trailPath)) {
      if (/<(TrailStep|DeadEnd|Experiment|Insight)\s+n=/.test(parsed.content)) {
        errors.push(`${rel(indexPath)} uses trail step tags but has no trail.json`);
      }
      if (fs.existsSync(path.join(dir, "log.md"))) {
        warnings.push(`${rel(dir)} has log.md but no trail.json (run: npm run trail -- ${rel(path.join(dir, "log.md"))})`);
      }
      continue;
    }
    fileCount++;
    let trail;
    try {
      trail = JSON.parse(fs.readFileSync(trailPath, "utf-8"));
    } catch (e) {
      errors.push(`${rel(trailPath)} isn't valid JSON: ${e.message}`);
      continue;
    }
    entry.steps = validateTrail(trail, { slug, id: data.id, file: rel(trailPath) });
    for (const r of Array.isArray(trail.resources) ? trail.resources : []) if (r && r.key) resourceKeys.add(r.key);
    checkTrailMatchesLog(trail, path.join(dir, "log.md"), rel(trailPath));
    checkStoryTags(parsed.content, trail, rel(indexPath));
  }

  /** <TrailStep n={4} />, <DeadEnd n />, <Experiment n />, <Insight n /> in the
   *  story must point at a step of a matching kind. */
  function checkStoryTags(body, trail, file) {
    const kinds = { DeadEnd: ["deadEnd"], Experiment: ["experiment"], Insight: ["insight", "now"] };
    const steps = new Map((Array.isArray(trail.steps) ? trail.steps : []).map((s) => [s && s.n, s]));
    // A card inside a paragraph renders a <div> in a <p> (a hydration error).
    body.split("\n").forEach((line, i, lines) => {
      const tag = /<(TrailStep|DeadEnd|Experiment|Insight)\s+n=\{?"?\d+"?\}?\s*\/>/.exec(line);
      if (!tag) return;
      const alone = line.trim() === tag[0] && !(lines[i - 1] || "").trim() && !(lines[i + 1] || "").trim();
      if (!alone) errors.push(`${file}: ${tag[0]} must be on its own line with a blank line above and below`);
    });
    for (const m of body.matchAll(/<(TrailStep|DeadEnd|Experiment|Insight)\s+n=\{?"?(\d+)"?\}?\s*\/>/g)) {
      const step = steps.get(Number(m[2]));
      if (!step) errors.push(`${file}: <${m[1]} n={${m[2]}} /> points at a step that doesn't exist`);
      else if (kinds[m[1]] && !kinds[m[1]].includes(step.kind)) {
        errors.push(`${file}: <${m[1]} n={${m[2]}} /> is a ${step.kind} step`);
      }
    }
  }

  /** trail.json must be what npm run trail makes from log.md today
   *  (ignoring "updated" and "layout"), so an edited log can't go stale. */
  function checkTrailMatchesLog(trail, logPath, file) {
    if (!fs.existsSync(logPath)) {
      errors.push(`${file} has no log.md beside it to be generated from`);
      return;
    }
    const fresh = trailFromLogFile(logPath);
    if (fresh.errors.length) {
      errors.push(`${rel(logPath)} doesn't parse: ${fresh.errors.join("; ")}`);
      return;
    }
    const strip = ({ updated, layout, ...rest }) => JSON.stringify(rest);
    if (strip(fresh.trail) !== strip(trail)) {
      errors.push(`${file} is out of date with log.md (run: npm run trail -- ${rel(logPath)})`);
    }
  }

  function validateTrail(trail, { slug, id, file }) {
    const bad = (msg) => errors.push(`${file}: ${msg}`);
    if (trail.version !== 1) bad(`"version" must be 1 (got ${JSON.stringify(trail.version)})`);
    if (trail.explorationId !== id) bad(`"explorationId" (${trail.explorationId}) must equal the id in index.mdx (${id})`);
    if (trail.slug !== slug) bad(`"slug" (${trail.slug}) must equal the folder name (${slug})`);

    const resources = new Map();
    for (const r of Array.isArray(trail.resources) ? trail.resources : []) {
      if (!r || typeof r.key !== "string") { bad("a resource has no key"); continue; }
      if (resources.has(r.key)) bad(`resource "${r.key}" is listed twice`);
      if (!/^(youtube|doi|isbn|arxiv|url|note):./.test(r.key)) bad(`resource key "${r.key}" has an unknown prefix`);
      if (!SOURCE_TYPES.includes(r.type)) bad(`resource "${r.key}" has unknown type "${r.type}"`);
      resources.set(r.key, r);
    }
    if (!Array.isArray(trail.resources)) bad(`"resources" must be a list`);

    const steps = Array.isArray(trail.steps) ? trail.steps : [];
    if (!Array.isArray(trail.steps) || steps.length === 0) bad(`"steps" must be a non-empty list`);
    const numbers = new Set();
    steps.forEach((s, i) => {
      if (!s || s.n !== i + 1) bad(`steps must be numbered 1..N with no gaps: position ${i + 1} has n = ${s && s.n}`);
      if (s) numbers.add(s.n);
      if (!s || !STEP_KINDS.includes(s.kind)) { bad(`step ${i + 1} has unknown kind "${s && s.kind}"`); return; }
      if ((s.kind === "source" || s.kind === "deadEnd") && !resources.has(s.resource)) {
        bad(`step ${s.n} uses resource "${s.resource}", which isn't in "resources"`);
      }
      if (s.kind === "experiment" && !s.title) bad(`experiment step ${s.n} has no title`);
      if (s.kind === "experiment" && s.duration !== undefined && !(Number.isInteger(s.duration) && s.duration > 0)) {
        bad(`experiment step ${s.n}: duration must be whole seconds`);
      }
    });
    if (steps[0] && steps[0].kind !== "question") bad(`step 1 must be the question`);

    for (const l of Array.isArray(trail.links) ? trail.links : []) {
      if (!numbers.has(l.from) || !numbers.has(l.to)) bad(`link ${l.from} → ${l.to} points at a step that doesn't exist`);
      if (!LINK_LABELS.includes(l.label)) bad(`link ${l.from} → ${l.to} has unknown label "${l.label}"`);
    }
    if (!Array.isArray(trail.links)) bad(`"links" must be a list`);

    const count = (k) => steps.filter((s) => s && s.kind === k).length;
    const expect = {
      sources: count("source") + count("deadEnd"),
      deadEnds: count("deadEnd"),
      experiments: count("experiment"),
      openThreads: count("openThread"),
    };
    for (const [k, v] of Object.entries(expect)) {
      if (!trail.summary || trail.summary[k] !== v) bad(`summary.${k} should be ${v} (regenerate with npm run trail)`);
    }
    return numbers;
  }

  /* ── 4. Builds and build logs ── */
  const builds = new Map(); // slug → { draft }
  const buildNumbers = new Map();
  const buildRefs = []; // exploration references, checked once all are known
  const buildsDir = path.join(CONTENT_DIR, "builds");
  for (const slug of listDirs(buildsDir)) {
    const dir = path.join(buildsDir, slug);
    const indexPath = path.join(dir, "index.mdx");
    if (!fs.existsSync(indexPath)) {
      errors.push(`Missing index.mdx in ${rel(dir)}`);
      continue;
    }
    const parsed = readFrontmatter(indexPath);
    if (!parsed) continue;
    const { data } = parsed;
    const draft = data.draft === true;
    builds.set(slug, { draft });
    checkId(data, indexPath);
    if (!Number.isInteger(data.number) || data.number < 1) {
      errors.push(`${where(indexPath, "number")} must be a whole number from 1`);
    } else if (buildNumbers.has(data.number)) {
      errors.push(`Build number ${data.number} is used by both ${buildNumbers.get(data.number)} and ${rel(indexPath)}`);
    } else buildNumbers.set(data.number, rel(indexPath));
    reqString(data, "title", indexPath);
    checkTopic(data, indexPath);
    if (reqString(data, "status", indexPath)) oneOf(data.status, BUILD_STATUS, where(indexPath, "status"));
    reqString(data, "description", indexPath);
    reqDay(data, "started", indexPath);
    optBool(data, "draft", indexPath);
    cardArt(data, indexPath);
    if (data.color != null) {
      const color = resolveBuildColor(data.color);
      if (!color) errors.push(`${where(indexPath, "color")} must be one of ${BUILD_COLOR_NAMES.join(", ")}, or a colour like "#0e2a2c"`);
      else if (worstTextContrast(color) < 4.5) {
        errors.push(`${where(indexPath, "color")} ${data.color} is too light: text on it falls to ${worstTextContrast(color).toFixed(2)}:1 (4.5:1 needed)`);
      }
    }

    if (!Array.isArray(data.milestones) || data.milestones.length === 0) {
      errors.push(`${where(indexPath, "milestones")} must be a non-empty list`);
    } else {
      data.milestones.forEach((m, i) => {
        const at = `milestone ${i + 1} in ${rel(indexPath)}`;
        if (!m || typeof m.title !== "string" || !m.title.trim()) errors.push(`${at} has no title`);
        if (!m || !isDay(m.date)) errors.push(`${at} needs a real "date" (YYYY-MM-DD)`);
        if (!m || typeof m.done !== "boolean") errors.push(`${at} needs "done: true | false"`);
      });
    }

    for (const s of stringList(data, "explorations", indexPath, { required: true })) {
      buildRefs.push({ slug: s, from: rel(indexPath), draft });
    }

    // Decided 1 Dec: no kit anywhere until the marketplace.
    if (data.kit !== undefined) errors.push(`"kit" isn't used until the marketplace (decided 1 Dec): ${rel(indexPath)}`);
    if (data.parts !== undefined) {
      if (!Array.isArray(data.parts)) errors.push(`${where(indexPath, "parts")} must be a list`);
      else data.parts.forEach((p, i) => {
        if (!p || typeof p.name !== "string" || !Number.isFinite(p.qty)) {
          errors.push(`part ${i + 1} in ${rel(indexPath)} needs "name" and a numeric "qty"`);
        }
      });
    }
    if (data.files !== undefined) {
      if (!Array.isArray(data.files)) errors.push(`${where(indexPath, "files")} must be a list`);
      else data.files.forEach((f, i) => {
        if (!f || typeof f.label !== "string" || typeof f.href !== "string") {
          errors.push(`file ${i + 1} in ${rel(indexPath)} needs "label" and "href"`);
        }
      });
    }

    const logsDir = path.join(dir, "logs");
    const logNumbers = new Map();
    for (const name of listFiles(logsDir, /\.mdx?$/)) {
      const logPath = path.join(logsDir, name);
      const m = LOG_FILE.exec(name);
      if (!m) {
        errors.push(`Build log file names must look like NN-<slug>.mdx: ${rel(logPath)}`);
        continue;
      }
      const n = Number(m[1]);
      if (logNumbers.has(n)) errors.push(`Build log number ${m[1]} is used twice: ${logNumbers.get(n)} and ${rel(logPath)}`);
      else logNumbers.set(n, rel(logPath));

      const logParsed = readFrontmatter(logPath);
      if (!logParsed) continue;
      const ld = logParsed.data;
      checkId(ld, logPath);
      reqString(ld, "title", logPath);
      reqDay(ld, "date", logPath);
      // Decided 3 Dec: expected / happened are optional (one quiet line when present).
      optString(ld, "expected", logPath);
      optString(ld, "happened", logPath);
      optString(ld, "broke", logPath);
      checkPhotos(ld.photos, slug, logPath);
      checkRefs(ld.refs, logPath, draft || ld.draft === true);
      optString(ld, "video", logPath);
      if (ld.duration !== undefined) {
        if (ld.video === undefined) errors.push(`"duration" without "video" in ${rel(logPath)}`);
        else if (!(Number.isInteger(ld.duration) && ld.duration > 0)) errors.push(`"duration" in ${rel(logPath)} must be whole seconds`);
      }
      optBool(ld, "draft", logPath);
      for (const s of stringList(ld, "explorations", logPath)) {
        buildRefs.push({ slug: s, from: rel(logPath), draft: draft || ld.draft === true });
      }
    }
  }

  /** `photos:` a list of file names in public/builds/<slug>/ (or /absolute
   *  public paths), each a string or { src, alt }. */
  function checkPhotos(list, build, file) {
    if (list === undefined) return;
    if (!Array.isArray(list)) return void errors.push(`${where(file, "photos")} must be a list`);
    list.forEach((p, i) => {
      const src = typeof p === "string" ? p : p && p.src;
      if (typeof src !== "string" || !src.trim()) return void errors.push(`photo ${i + 1} in ${rel(file)} needs "src"`);
      if (p && typeof p === "object" && p.alt !== undefined && (typeof p.alt !== "string" || !p.alt.trim())) {
        errors.push(`photo ${i + 1} in ${rel(file)}: "alt" must be a non-empty string`);
      }
      const url = src.startsWith("/") ? src : `/builds/${build}/${src}`;
      if (!fs.existsSync(path.join(process.cwd(), "public", url))) errors.push(`photo ${i + 1} in ${rel(file)}: public${url} doesn't exist`);
    });
  }

  /** `refs:` exploration slugs, resource keys from a trail, or
   *  { key, title, type?, url? } for a resource no trail has. */
  function checkRefs(list, file, draft) {
    if (list === undefined) return;
    if (!Array.isArray(list)) return void errors.push(`${where(file, "refs")} must be a list`);
    list.forEach((r, i) => {
      const at = `ref ${i + 1} in ${rel(file)}`;
      if (typeof r === "string") {
        if (r.includes(":")) {
          if (!resourceKeys.has(r)) errors.push(`${at}: "${r}" isn't a resource in any trail (give it a title: { key, title })`);
        } else buildRefs.push({ slug: r, from: rel(file), draft });
        return;
      }
      if (!r || typeof r.key !== "string" || typeof r.title !== "string" || !r.title.trim()) {
        return void errors.push(`${at} must be an exploration slug, a trail resource key, or { key, title }`);
      }
      const prefix = r.key.slice(0, r.key.indexOf(":"));
      if (!REF_PREFIXES.includes(prefix) || r.key.length <= prefix.length + 1) {
        errors.push(`${at}: "${r.key}" needs one of ${REF_PREFIXES.map((x) => x + ":").join(" ")}`);
      }
      if (r.type !== undefined) oneOf(r.type, SOURCE_TYPES, `${at} "type"`);
      if (r.url !== undefined && !/^https?:\/\//.test(r.url)) errors.push(`${at}: "url" must start with http(s)://`);
    });
  }

  function checkPublishedRef(ref, target, label) {
    if (!ref.draft && target.draft) {
      errors.push(`${ref.from} is published but links to the draft ${label}; it would break in production`);
    }
  }

  for (const ref of buildRefs) {
    const e = explorations.get(ref.slug);
    if (!e) errors.push(`${ref.from} lists exploration "${ref.slug}", which doesn't exist`);
    else checkPublishedRef(ref, e, `exploration "${ref.slug}"`);
  }


  /* ── Slugs: explorations and builds share /<slug>. A slug may not be a
     reserved top-level name (scripts/reserved-slugs.js) or another
     exploration's or build's slug. Drafts too: previews serve them. ── */
  const reserved = new Set(reservedSlugs(redirectSources));
  for (const [slug, kind] of [...[...explorations.keys()].map((s) => [s, "exploration"]), ...[...builds.keys()].map((s) => [s, "build"])]) {
    if (reserved.has(slug)) errors.push(`The ${kind} slug "${slug}" is a reserved name (a route, redirect or public folder at /${slug}); rename its folder`);
  }
  for (const slug of explorations.keys()) {
    if (builds.has(slug)) errors.push(`"${slug}" is both an exploration and a build slug; both would live at /${slug}`);
  }

  /* ── 5. Quick questions ── */
  const questionsDir = path.join(CONTENT_DIR, "questions");
  for (const name of listFiles(questionsDir, /\.mdx?$/)) {
    const qPath = path.join(questionsDir, name);
    if (!name.endsWith(".md")) {
      errors.push(`Quick questions are .md files: ${rel(qPath)}`);
      continue;
    }
    const parsed = readFrontmatter(qPath);
    if (!parsed) continue;
    const { data } = parsed;
    checkId(data, qPath);
    reqString(data, "question", qPath);
    reqString(data, "hook", qPath);
    reqDay(data, "published", qPath);
    optBool(data, "draft", qPath);
    const ref = { from: rel(qPath), draft: data.draft === true };

    const links = data.links;
    if (!Array.isArray(links) || links.length < 1 || links.length > 3) {
      errors.push(`${where(qPath, "links")} must list 1 to 3 links`);
      continue;
    }
    links.forEach((l, i) => {
      const at = `link ${i + 1} in ${rel(qPath)}`;
      if (!l || !LINK_TYPES.includes(l.type)) {
        errors.push(`${at}: "type" must be one of ${LINK_TYPES.join(" | ")}`);
        return;
      }
      if (typeof l.slug !== "string" || !l.slug) {
        errors.push(`${at} has no "slug"`);
        return;
      }
      if (l.type === "build") {
        const b = builds.get(l.slug);
        if (!b) errors.push(`${at} points at build "${l.slug}", which doesn't exist`);
        else checkPublishedRef(ref, b, `build "${l.slug}"`);
        return;
      }
      const e = explorations.get(l.slug);
      if (!e) {
        errors.push(`${at} points at exploration "${l.slug}", which doesn't exist`);
        return;
      }
      checkPublishedRef(ref, e, `exploration "${l.slug}"`);
      if (l.type === "step") {
        if (!Number.isInteger(l.step)) errors.push(`${at} is a step link but has no "step" number`);
        else if (!e.steps) errors.push(`${at} points at step ${l.step} of "${l.slug}", which has no trail.json`);
        else if (!e.steps.has(l.step)) errors.push(`${at} points at step ${l.step} of "${l.slug}", which doesn't exist`);
      } else if (l.step !== undefined) {
        errors.push(`${at} has a "step" but its type is "${l.type}" (use type: step)`);
      }
    });
  }

  /* ── Homepage curation: hero + Most Popular fallback (exploration slugs) ── */
  const curationPath = path.join(CONTENT_DIR, "curation", "homepage.mdx");
  if (fs.existsSync(curationPath)) {
    const parsed = readFrontmatter(curationPath);
    const data = parsed ? parsed.data : {};
    if (data.hero !== undefined) {
      const e = explorations.get(data.hero);
      if (!e) errors.push(`${rel(curationPath)}: hero "${data.hero}" isn't an exploration`);
      else if (e.draft) errors.push(`${rel(curationPath)}: hero "${data.hero}" is a draft; the live homepage would have no hero`);
    }
    for (const key of Object.keys(data)) {
      if (key !== "hero") errors.push(`${rel(curationPath)}: unknown key "${key}" (only "hero" is used)`);
    }
  }

  /* ── Ids are unique across every content type ── */
  for (const [id, filesWithId] of idToFiles) {
    if (filesWithId.length > 1) {
      errors.push(`Duplicate "id" (${id}) shared by: ${filesWithId.join(", ")}`);
    }
  }

  for (const w of warnings) console.warn(`content warning: ${w}`);

  if (errors.length > 0) {
    const message = [
      "Content validation failed:",
      ...errors.map((e) => `  - ${e}`),
    ].join("\n");
    throw new Error(message);
  }

  return { fileCount, uniqueIds: idToFiles.size };
}

module.exports = { validateContent };

if (require.main === module) {
  try {
    const { fileCount, uniqueIds } = validateContent();
    console.log(
      `Content validation passed (${fileCount} files, ${uniqueIds} unique ids).`
    );
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
