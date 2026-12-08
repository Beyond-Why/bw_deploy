// npm run verify: validate content, type-check and build, then load every
// route below in a real browser at phone and desktop widths. Screenshots go
// to .verify/. Exits non-zero on any failure. Add routes here every step.
//
// mode "prod": served by `next start` after the build.
// mode "dev":  served by `next dev` (for /dev/*, which is 404 in production).
// mode "preview": built and served with VERCEL_ENV=preview (drafts shown).
// redirect:    the expected Location (path + query + hash) of a 308.
// hover:       a selector; at 1440 also saves <name>-hover.png with it hovered.
// lightbox:    open the first log photo: no overflow with it open, Esc closes
//              it; also saves <name>-top.png, -log.png and -lightbox.png.
// banner:      the build banner's selector: hovering (1440) / tapping (390) a
//              small photo must switch the big one, without leaving the
//              page; saves <name>-banner.png and <name>-banner-switched.png.
// expands:     an element id the URL's #hash points at, hidden on first load
//              ("Show earlier logs"): it must be shown and scrolled into view.
// panel:       "build" | "exploration". 1440: the edge tab opens the side
//              panel, Esc closes it and focus returns to the tab, again with
//              reduced motion; explorations list a card in Explore and never
//              the page itself. 390: the comment button opens the sheet.
//              No overflow while open. Saves -tab, -mid (paused 120ms in),
//              -open / -explore / -discussion and -sheet screenshots.
//              Closing must leave every heading, image and button where it was
//              before opening (no layout shift).
// opens:       the side panel tab the URL's #hash must open on load.
// question:    open the first quick question; saves <name>-question.png.
// colors:      /dev/kit's six build-colour banners (screenshot -colors).
// films:       /dev/kit's banner timeline fixtures: 2, 3 and 4 photos spread
//              evenly across the full width.
// widths:      overrides WIDTHS for this route.
// article:     an exploration page: no Full / Focus control; saves -top,
//              -aside (the first quiet aside, else the second section) and
//              -end (the discussion box and "Keep exploring") screenshots.
// trail:       the research trail canvas (at 390 and 1440): the button opens
//              the dialog and Esc closes it at the same scroll position;
//              ghost "your turn" nodes and a not-chased stub render;
//              selecting step 2 (YouTube) shows "Watch on YouTube" with its
//              link; no overflow. React Flow must not be in the page's
//              initial JS, and the canvas chunk must preload before the
//              click. Saves -trail, -trail-selected and -trail-open-thread.
// trailStep:   the URL's #trail / #trail-step-N opens the canvas on load,
//              with that step's details (null: none); with a step, "Read
//              this part of the story" closes it and lands on the anchor.
// noTrail:     an exploration with no trail.json: no Research trail button.
// contentType: with screenshot: false, the expected Content-Type.
// fonts:       the UI font must be applied and loaded: the nav's Log in
//              button, card meta lines and kickers on the page (at least one
//              of the two) must have Inter first in their computed
//              font-family, and document.fonts must report Inter loaded.
// draft:       true if the page must show a DRAFT pill (proves the check below
//              can see one). In prod mode a DRAFT pill is always a failure.

const FIELD = "/the-field-that-powers-the-world";
const DD = "/deep-dives/the-field-that-powers-the-world";

const ROUTES = [
  // v2-home: production shows only what's published; dev adds the SAMPLE drafts.
  { path: "/", mode: "prod" },
  { path: "/", mode: "dev", hover: "#feed article:has([data-pop])", banner: "#builds", question: true },
  { path: "/explore", mode: "prod", redirect: "/" },
  { path: "/builds", mode: "prod", redirect: "/#builds" },
  // v2-explore: explorations and builds live at /<slug>.
  { path: FIELD, mode: "prod", panel: "exploration", article: true, noTrail: true, fonts: true },
  { path: `${FIELD}?view=trail`, mode: "prod", redirect: `${FIELD}#trail` },
  { path: `${FIELD}#episode-3`, mode: "prod", expands: "episode-3" },
  { path: "/explore/the-field-that-powers-the-world", mode: "prod", redirect: FIELD },
  { path: "/explore/the-field-that-powers-the-world?view=trail", mode: "prod", redirect: `${FIELD}#trail` },
  { path: "/explore/no-such-thing", mode: "prod", redirect: "/no-such-thing" },
  { path: "/builds/no-such-thing", mode: "prod", redirect: "/no-such-thing" },
  { path: "/deep-dives", mode: "prod", redirect: "/" },
  { path: DD, mode: "prod", redirect: FIELD },
  { path: `${DD}/episode_1`, mode: "prod", redirect: `${FIELD}#episode-1` },
  { path: `${DD}/episode_2`, mode: "prod", redirect: `${FIELD}#episode-2` },
  { path: `${DD}/episode_3`, mode: "prod", redirect: `${FIELD}#episode-3` },
  { path: `${DD}/episode_4`, mode: "prod", redirect: `${FIELD}#episode-4` },
  { path: `${DD}/episode_9`, mode: "prod", redirect: "/" },
  { path: "/builder-log", mode: "prod", redirect: "/" },
  { path: "/builder-log/anything/episode_1", mode: "prod", redirect: "/" },
  { path: "/insight-cards", mode: "prod", redirect: "/" },
  { path: "/insight-cards/anything/card_1", mode: "prod", redirect: "/" },
  { path: "/no-such-thing", mode: "prod", status: 404, screenshot: false },
  { path: `${FIELD}/no-such-thing`, mode: "prod", status: 404, screenshot: false },
  { path: "/robots.txt", mode: "prod", screenshot: false },
  // v2-launch: the designed 404, icons, and unknown file-like names.
  { path: "/a-page-that-moved", mode: "prod", status: 404 },
  { path: "/favicon.ico", mode: "prod", screenshot: false, contentType: "image/x-icon" },
  { path: "/apple-icon.png", mode: "prod", screenshot: false, contentType: "image/png" },
  { path: "/nothing-here.png", mode: "prod", status: 404, screenshot: false },
  // The Field's share image is its thumbnail (a 1280×720 JPEG).
  { path: `${FIELD}/opengraph-image/card`, mode: "prod", screenshot: false, contentType: "image/jpeg" },
  // Drafts (the samples) only exist in dev and on previews.
  { path: "/sample-trail", mode: "dev", article: true },
  { path: "/sample-trail?view=trail", mode: "dev", redirect: "/sample-trail#trail" },
  { path: "/sample-trail#trail", mode: "dev", trailStep: null },
  { path: "/esp32-drone", mode: "dev", lightbox: true },
  { path: "/resources/youtube-qJZ1Ez28C-A", mode: "dev" },
  // v2-ui-kit / v2-content-model
  { path: "/dev/kit", mode: "dev", films: true, colors: true },
  { path: "/dev/content", mode: "dev" },
  // Preview deployments show drafts (with DRAFT pills); production never does.
  { path: "/", mode: "preview", hover: "#feed article:has([data-pop])", banner: "#builds", question: true, draft: true, fonts: true },
  { path: "/sample-trail", mode: "preview", panel: "exploration", article: true, trail: true, widths: [390, 1024, 1280, 1440, 1920] },
  { path: "/sample-trail#trail-step-5", mode: "preview", trailStep: 5 },
  { path: "/sample-trail?view=trail", mode: "preview", redirect: "/sample-trail#trail" },
  { path: "/esp32-drone", mode: "preview", lightbox: true, panel: "build", fonts: true },
  { path: "/esp32-drone#log-01", mode: "preview", expands: "log-01" },
  { path: "/esp32-drone#discussion", mode: "preview", opens: "discussion" },
  { path: "/sample-trail#explore", mode: "preview", opens: "explore" },
  { path: "/explore/sample-trail", mode: "preview", redirect: "/sample-trail" },
  { path: "/explore/sample-trail?view=trail", mode: "preview", redirect: "/sample-trail#trail" },
  { path: "/builds/esp32-drone", mode: "preview", redirect: "/esp32-drone" },
  { path: "/builds/esp32-drone/sample-drone.webp", mode: "preview", screenshot: false },
  { path: "/sample-trail", mode: "prod", status: 404, screenshot: false },
  { path: "/esp32-drone", mode: "prod", status: 404, screenshot: false },
  { path: "/sitemap.xml", mode: "preview", screenshot: false, notContains: "sample" },
  { path: "/sample-trail/opengraph-image/card", mode: "preview", status: 404, screenshot: false },
];

const WIDTHS = [390, 1440];
const OUT = ".verify";

import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import net from "node:net";
import { chromium } from "playwright";

// The local Supabase isn't running: its failures are expected, not bugs.
const DB_DOWN = /127\.0\.0\.1:(5432|54321)|localhost:(5432|54321)|ECONNREFUSED/;

// "preview" builds and serves as a Vercel preview would: drafts shown.
// "prod" builds and serves as Vercel production would.
const envFor = (mode) =>
  mode === "preview" ? { ...process.env, VERCEL_ENV: "preview" }
  : mode === "prod" ? { ...process.env, VERCEL_ENV: "production" }
  : process.env;

function step(name, cmd, args, env = process.env) {
  process.stdout.write(`\n▶ ${name}\n`);
  const r = spawnSync(cmd, args, { stdio: "inherit", env });
  if (r.status !== 0) {
    console.error(`\n✖ ${name} failed (exit ${r.status}).`);
    process.exit(1);
  }
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function startServer(mode) {
  const port = await freePort();
  const args = mode === "dev" ? ["next", "dev", "-p", String(port)] : ["next", "start", "-p", String(port)];
  const child = spawn("npx", args, { stdio: ["ignore", "pipe", "pipe"], env: envFor(mode), detached: true });
  let log = "";
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  const base = `http://localhost:${port}`; // next dev rejects HMR from 127.0.0.1
  for (let i = 0; i < 120; i++) {
    try {
      await fetch(base, { redirect: "manual" });
      return { base, stop: () => process.kill(-child.pid, "SIGTERM"), log: () => log };
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  process.kill(-child.pid, "SIGTERM");
  throw new Error(`next ${mode} didn't start:\n${log}`);
}

const fileName = (path, width, mode) =>
  `${(path === "/" ? "home" : path.slice(1)).replace(/[^a-z0-9-]+/gi, "_").replace(/_+$/, "")}${mode === "prod" ? "" : `-${mode}`}-${width}.png`;

/** Run in the page: UI text set in Inter, and Inter actually loaded. A build
 *  whose <html> font class the CSS doesn't define silently falls back to
 *  the body's serif. */
async function fontCheck() {
  await document.fonts.ready;
  const out = [];
  // Family names match case-insensitively (next/font/local names them after the const: "inter").
  const first = (el) => getComputedStyle(el).fontFamily.split(",")[0].trim().replace(/^["']|["']$/g, "").toLowerCase();
  const login = [...document.querySelectorAll("header button, header a, nav button, nav a")].find((e) => /^\s*log in\s*$/i.test(e.textContent));
  if (!login) out.push("fonts: no Log in button in the nav");
  else if (first(login) !== "inter") out.push(`fonts: Log in is set in ${first(login)}, not Inter`);
  const others = [
    ["card meta line", document.querySelector('[class*="ExplorationCard_meta__"]')],
    ["kicker", document.querySelector('[class*="_kicker__"]')],
  ].filter(([, el]) => el);
  if (!others.length) out.push("fonts: no card meta line or kicker on the page");
  for (const [name, el] of others) if (first(el) !== "inter") out.push(`fonts: the ${name} is set in ${first(el)}, not Inter`);
  if (!getComputedStyle(document.documentElement).getPropertyValue("--font-inter").trim())
    out.push("fonts: --font-inter is not set on <html> (its next/font class isn't in the CSS)");
  if (![...document.fonts].some((f) => f.family.replace(/["']/g, "").toLowerCase() === "inter" && f.status === "loaded"))
    out.push("fonts: document.fonts has no loaded Inter face");
  return out;
}

/** Run in the page: overflow, alt text, accessible names, h1 count. */
function audit() {
  const visible = (el) => {
    const s = getComputedStyle(el);
    return s.display !== "none" && s.visibility !== "hidden" && el.getClientRects().length > 0;
  };
  const name = (el) => {
    const label = el.getAttribute("aria-label");
    if (label && label.trim()) return label.trim();
    const by = el.getAttribute("aria-labelledby");
    if (by) {
      const t = by.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? "").join(" ").trim();
      if (t) return t;
    }
    const text = (el.innerText || el.textContent || "").trim();
    if (text) return text;
    const img = el.querySelector("img[alt]:not([alt=''])");
    if (img) return img.getAttribute("alt");
    return (el.getAttribute("title") || el.querySelector("svg title")?.textContent || "").trim();
  };
  const describe = (el) => `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${el.getAttribute("href") ? `[href="${el.getAttribute("href")}"]` : ""}${el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : ""}`;

  const doc = document.documentElement;
  const overflow = doc.scrollWidth > doc.clientWidth ? `${doc.scrollWidth} > ${doc.clientWidth}` : null;
  const noAlt = [...document.querySelectorAll("img:not([alt])")].map(describe);
  const unnamed = [...document.querySelectorAll("a[href], button, [role=button]")]
    .filter((el) => !el.closest("[aria-hidden=true]") && visible(el) && !name(el))
    .map(describe);
  const h1 = document.querySelectorAll("h1").length;
  const title = document.title.trim();
  const drafts = document.querySelectorAll("[data-draft-pill]").length;
  // On a page shorter than the screen, the footer sits at the bottom edge.
  const footer = document.querySelector("body > footer");
  const short = doc.scrollHeight <= window.innerHeight + 1;
  const gap = footer && short ? Math.round(window.innerHeight - footer.getBoundingClientRect().bottom) : 0;
  return { overflow, noAlt, unnamed, h1, title, drafts, footerGap: gap > 1 ? gap : 0 };
}

// Where the page's landmarks sit (viewport coordinates), to catch layout shift.
const layoutMarks = (page) =>
  page.evaluate(() => {
    // The panel's own content (mounted on first open) isn't part of the page.
    const els = [...document.querySelectorAll("main h1, main h2, main h3, main img, main button, nav, footer")]
      .filter((e) => !e.closest("[data-side-panel], #side-panel"))
      .slice(0, 80);
    return JSON.stringify([window.scrollY, document.documentElement.clientWidth, ...els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width)]; })]);
  });
const shifted = (a, b) => {
  const x = JSON.parse(a), y = JSON.parse(b);
  if (x[0] !== y[0]) return `scroll ${x[0]} → ${y[0]}`;
  if (x[1] !== y[1]) return `page width ${x[1]} → ${y[1]}`;
  const i = x.findIndex((v, k) => k > 1 && JSON.stringify(v) !== JSON.stringify(y[k]));
  return i > 1 ? `element ${i - 2} moved ${JSON.stringify(x[i])} → ${JSON.stringify(y[i])}` : null;
};

async function checkFilms(page, problems) {
  const r = await page.evaluate(() =>
    [2, 3, 4].map((n) => {
      const film = document.querySelector(`[data-film-fixture="${n}"] ol`);
      if (!film) return { n, missing: true };
      const f = film.getBoundingClientRect();
      const boxes = [...film.querySelectorAll("[data-film-item]")].map((a) => a.getBoundingClientRect());
      const widths = boxes.map((b) => b.width);
      const gaps = boxes.slice(1).map((b, i) => b.left - boxes[i].right);
      return {
        n,
        count: boxes.length,
        widthSpread: Math.max(...widths) - Math.min(...widths),
        gapSpread: gaps.length ? Math.max(...gaps) - Math.min(...gaps) : 0,
        leftGap: boxes.length ? boxes[0].left - f.left : 0,
        rightGap: boxes.length ? f.right - boxes[boxes.length - 1].right : 0,
        scrolls: film.parentElement.scrollWidth > film.parentElement.clientWidth + 1,
      };
    }),
  );
  for (const f of r) {
    if (f.missing) problems.push(`films: no ${f.n}-photo fixture`);
    else if (f.count !== f.n) problems.push(`films: ${f.count} photos in the ${f.n}-photo fixture`);
    else if (f.widthSpread > 1 || f.gapSpread > 1) problems.push(`films: ${f.n} photos unevenly spaced (widths ±${f.widthSpread.toFixed(1)}, gaps ±${f.gapSpread.toFixed(1)})`);
    else if (!f.scrolls && f.rightGap > 6) problems.push(`films: ${f.n} photos leave ${Math.round(f.rightGap)}px empty on the right`);
  }
}

const panelState = (page) => page.evaluate(() => document.querySelector("[data-side-panel]")?.getAttribute("data-side-panel") ?? null);
const overflowNow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const REACT_FLOW = "react-flow__"; // class names only React Flow's code contains

/** Script URLs in a page's HTML: its initial JS. */
async function initialScripts(base, url) {
  const html = await (await fetch(url)).text();
  return [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => new URL(m[1].replace(/&amp;/g, "&"), base).href);
}

async function checkTrail(page, base, url, width, shot, problems) {
  try {
    const canvasChunks = new Map();
    page.on("response", async (r) => {
      if (!r.url().endsWith(".js") || r.status() !== 200) return;
      try {
        const body = await r.body();
        if (body.includes(REACT_FLOW)) canvasChunks.set(r.url(), body.length);
      } catch {}
    });
    if (width === 1440) {
      for (const src of await initialScripts(base, url)) {
        const js = await (await fetch(src)).text();
        if (js.includes(REACT_FLOW)) problems.push(`React Flow is in the initial JS: ${src.replace(base, "")}`);
      }
      // Preloaded while idle: hovering nothing, the chunk arrives on its own.
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(2500);
      if (!canvasChunks.size) problems.push("the trail canvas chunk did not preload after the story rendered");
      else {
        const { gzipSync } = await import("node:zlib");
        for (const u of canvasChunks.keys()) {
          const js = Buffer.from(await (await fetch(u)).arrayBuffer());
          console.log(`  trail canvas chunk (preloaded on idle): ${u.replace(base, "")} ${(js.length / 1024).toFixed(1)} kB, ${(gzipSync(js).length / 1024).toFixed(1)} kB gzipped`);
        }
      }
    }
    await page.evaluate(() => window.scrollTo({ top: 700, behavior: "instant" }));
    await page.waitForTimeout(200);
    const before = await page.evaluate(() => window.scrollY);
    await page.locator("[data-trail-button]").evaluate((el) => el.click());
    await page.waitForSelector("[data-trail-overlay][role=dialog] [data-trail-node]", { timeout: 20_000 });
    await page.waitForTimeout(700);
    const state = await page.evaluate(() => ({
      hash: location.hash,
      focusInside: !!document.activeElement?.closest("[data-trail-overlay]"),
      ghosts: document.querySelectorAll("[data-trail-ghost]").length,
      stubs: document.querySelectorAll(".react-flow__edge.stub").length,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      unnamed: [...document.querySelectorAll("[data-trail-overlay] button, [data-trail-overlay] a")].filter((el) => !(el.getAttribute("aria-label") || el.textContent.trim())).length,
    }));
    if (state.hash !== "#trail") problems.push(`trail: hash is "${state.hash}", expected #trail`);
    if (!state.focusInside) problems.push("trail: focus did not move into the dialog");
    if (state.ghosts < 2) problems.push(`trail: ${state.ghosts} "your turn" nodes, expected 2`);
    if (!state.stubs) problems.push("trail: no not-chased stub");
    if (state.overflow > 0) problems.push(`trail: horizontal overflow (${state.overflow}px)`);
    if (state.unnamed) problems.push(`trail: ${state.unnamed} controls without a name`);
    await shot("trail");

    if (width === 1440) {
      const box = await page.evaluate(() => {
        const els = [document.querySelector('[data-trail-node="7"]'), ...document.querySelectorAll("[data-trail-ghost]")].map((e) => e.closest(".react-flow__node") ?? e);
        const rs = els.map((e) => e.getBoundingClientRect());
        const x = Math.max(0, Math.min(...rs.map((r) => r.left)) - 40), y = Math.max(0, Math.min(...rs.map((r) => r.top)) - 40);
        return { x, y, width: Math.min(innerWidth - x, Math.max(...rs.map((r) => r.right)) - x + 40), height: Math.min(innerHeight - y, Math.max(...rs.map((r) => r.bottom)) - y + 40) };
      });
      await shot("trail-open-thread", { clip: box });
    }

    await page.locator('[data-trail-node="2"]').click();
    await page.waitForSelector('[data-trail-details="2"]');
    await page.waitForTimeout(500);
    const src = await page.locator("[data-trail-source]");
    const label = (await src.textContent())?.trim();
    const href = await src.getAttribute("href");
    if (label !== "Watch on YouTube" || !/^https:\/\/www\.youtube\.com\/watch\?v=qJZ1Ez28C-A/.test(href ?? "")) {
      problems.push(`trail: step 2 shows "${label}" → ${href}, expected Watch on YouTube`);
    }
    const dimmed = await page.evaluate(() => document.querySelectorAll("[data-dim]").length);
    if (!dimmed) problems.push("trail: selecting a step dims nothing");
    await shot("trail-selected");

    await page.keyboard.press("Escape"); // the details
    await page.keyboard.press("Escape"); // the canvas
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => ({ open: !!document.querySelector("[data-trail-overlay]"), y: window.scrollY, hash: location.hash }));
    if (after.open) problems.push("trail: Esc didn't close the canvas");
    if (Math.abs(after.y - before) > 2) problems.push(`trail: closed at scroll ${after.y}, opened at ${before}`);
    if (after.hash) problems.push(`trail: hash "${after.hash}" left after closing`);
  } catch (e) {
    problems.push(`trail: ${e.message.split("\n")[0]}`);
  }
}

async function checkTrailStep(page, n, shot, problems) {
  try {
    await page.goto(page.url(), { waitUntil: "networkidle" });
    await page.waitForSelector("[data-trail-overlay] [data-trail-node]", { timeout: 20_000 });
    await page.waitForTimeout(700);
    const sel = await page.evaluate(() => document.querySelector("[data-trail-details]")?.getAttribute("data-trail-details") ?? null);
    if (String(sel) !== String(n)) problems.push(`trail: opened with step ${sel} selected, expected ${n}`);
    if (n === null) return;
    const inView = await page.evaluate((k) => {
      const r = document.querySelector(`[data-trail-node="${k}"]`).getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight;
    }, n);
    if (!inView) problems.push(`trail: step ${n} isn't on screen`);
    await shot("trail-step");
    await page.locator("[data-trail-read-story]").click();
    await page.waitForTimeout(500);
    const r = await page.evaluate((k) => ({ open: !!document.querySelector("[data-trail-overlay]"), top: document.getElementById(`trail-step-${k}`)?.getBoundingClientRect().top ?? null }), n);
    if (r.open) problems.push('trail: "Read this part of the story" left the canvas open');
    if (r.top === null || r.top < -2 || r.top > 200) problems.push(`trail: "Read this part of the story" put the anchor at ${r.top}px`);
  } catch (e) {
    problems.push(`trail: ${e.message.split("\n")[0]}`);
  }
}

async function checkPanel(page, route, width, shot, problems) {
  // Instant: the site scrolls smoothly, and earlier checks may have left the page at the bottom.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(300);
  if (width >= 768) {
    const tab = page.locator("[data-panel-tab]");
    await shot("tab");
    const marks = await layoutMarks(page);
    // Mid-animation: freeze every running animation 120ms in.
    await tab.click();
    await page.evaluate(() =>
      document.getAnimations().forEach((a) => {
        a.pause();
        a.currentTime = 120;
      }),
    );
    await shot("mid");
    await page.evaluate(() => document.getAnimations().forEach((a) => a.play()));
    await page.waitForTimeout(500);
    if ((await panelState(page)) !== "open") problems.push("the tab didn't open the panel");
    const inside = await page.evaluate(() => !!document.activeElement?.closest("[data-side-panel]"));
    if (!inside) problems.push("focus didn't move into the panel");
    const over = await overflowNow(page);
    if (over > 0) problems.push(`horizontal overflow with the panel open (${over}px)`);
    if (route.panel === "exploration") {
      const slug = route.path.split("/").pop();
      const first = await page.evaluate(() => document.querySelector("[data-side-panel]")?.getAttribute("data-tab"));
      const items = await page.locator("[data-panel-explore] [data-compact-card]").count();
      if (items < 2 && first !== "discussion") problems.push(`Explore has ${items} item(s) but the panel opened on ${first}`);
      if (items >= 2 && first !== "explore") problems.push(`the panel opened on ${first}, expected explore`);
      await page.locator("#panel-tab-explore").click();
      await page.waitForTimeout(300);
      const cards = await page.locator("[data-panel-explore] [data-compact-card]").evaluateAll((els) => els.map((e) => e.getAttribute("data-compact-card")));
      // Production has one published exploration, so only previews must list one.
      if (cards.length === 0 && route.mode !== "prod") problems.push("the Explore tab lists no cards");
      if (cards.includes(slug)) problems.push("the Explore tab lists the current page");
      await shot("explore");
      await page.locator("#panel-tab-discussion").click();
      await page.waitForTimeout(800);
      await shot("discussion");
    } else {
      await page.waitForTimeout(500);
      await shot("open");
    }
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    if ((await panelState(page)) !== null) problems.push("Esc didn't close the panel");
    const back = await page.evaluate(() => document.activeElement?.hasAttribute("data-panel-tab") ?? false);
    if (!back) problems.push("focus didn't return to the tab");
    const moved = shifted(marks, await layoutMarks(page));
    if (moved) problems.push(`layout shift after closing the panel: ${moved}`);
  } else {
    if (await page.locator("[data-panel-tab]").isVisible()) problems.push("the edge tab shows on a phone");
    // Centred, so the click needn't scroll it out from under the fixed navbar.
    await page.locator("[data-comment-button]").first().evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.waitForTimeout(200);
    const marks = await layoutMarks(page);
    await page.locator("[data-comment-button]").first().click();
    await page.waitForTimeout(700);
    if ((await panelState(page)) !== "open") problems.push("the comment button didn't open the sheet");
    const over = await overflowNow(page);
    if (over > 0) problems.push(`horizontal overflow with the sheet open (${over}px)`);
    await shot("sheet");
    await page.locator("[data-side-panel] button[aria-label=Close]").click();
    await page.waitForTimeout(600);
    if ((await panelState(page)) !== null) problems.push("✕ didn't close the sheet");
    const moved = shifted(marks, await layoutMarks(page));
    if (moved) problems.push(`layout shift after closing the sheet: ${moved}`);
    if (route.panel === "exploration") {
      await page.locator("[data-panel-compass]").click();
      await page.waitForTimeout(700);
      const tab = await page.evaluate(() => document.querySelector("[data-side-panel]")?.getAttribute("data-tab"));
      if (tab !== "explore") problems.push("the navbar compass didn't open the sheet on Explore");
      await shot("sheet-explore");
    }
  }
}

async function checkRoute(browser, base, route) {
  const results = [];
  const url = base + route.path;

  const res = await fetch(url, { redirect: "manual" });
  if (route.redirect) {
    const loc = res.headers.get("location") ?? "";
    const got = loc ? (() => { const u = new URL(loc, base); return u.pathname + u.search + u.hash; })() : "(none)";
    const ok = res.status === 308 && got === route.redirect;
    results.push({ route: route.path, width: "-", status: `${res.status} → ${got}`, problems: ok ? [] : [`expected 308 → ${route.redirect}`] });
    return results;
  }
  const statusProblem = res.status === (route.status ?? 200) ? [] : [`status ${res.status}, expected ${route.status ?? 200}`];
  if (route.opens) {
    for (const width of WIDTHS) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const problems = [...statusProblem];
      page.on("pageerror", (e) => problems.push(`page error: ${e.message.slice(0, 200)}`));
      await page.goto(url, { waitUntil: "networkidle", timeout: 60_000 });
      await page.waitForTimeout(800);
      const r = await page.evaluate(() => {
        const p = document.querySelector("[data-side-panel]");
        return { state: p?.getAttribute("data-side-panel") ?? null, tab: p?.getAttribute("data-tab") ?? null };
      });
      if (r.state !== "open") problems.push(`the side panel didn't open on load (${r.state ?? "closed"})`);
      else if (r.tab !== route.opens) problems.push(`the side panel opened on ${r.tab}, expected ${route.opens}`);
      await page.screenshot({ path: `${OUT}/${fileName(route.path, width, route.mode)}` });
      await page.close();
      results.push({ route: `${route.path} (${route.mode})`, width, status: String(res.status), problems });
    }
    return results;
  }
  if (route.expands) {
    for (const width of WIDTHS) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const problems = [...statusProblem];
      page.on("pageerror", (e) => problems.push(`page error: ${e.message.slice(0, 200)}`));
      await page.goto(url, { waitUntil: "networkidle", timeout: 60_000 });
      await page.waitForTimeout(1200);
      const r = await page.evaluate((id) => {
        const el = document.getElementById(id);
        if (!el) return { found: false };
        const box = el.getBoundingClientRect();
        return { found: true, hidden: el.hidden || box.height === 0, top: Math.round(box.top), vh: window.innerHeight };
      }, route.expands);
      if (!r.found) problems.push(`#${route.expands} isn't on the page`);
      else if (r.hidden) problems.push(`#${route.expands} is still hidden`);
      else if (r.top < 0 || r.top > r.vh / 2) problems.push(`#${route.expands} wasn't scrolled into view (top ${r.top}px)`);
      await page.screenshot({ path: `${OUT}/${fileName(route.path, width, route.mode)}` });
      await page.close();
      results.push({ route: `${route.path} (${route.mode})`, width, status: String(res.status), problems });
    }
    return results;
  }
  if (route.screenshot === false) {
    const problems = [...statusProblem];
    if (route.notContains && (await res.text()).includes(route.notContains)) problems.push(`contains "${route.notContains}"`);
    if (route.contentType && !(res.headers.get("content-type") ?? "").startsWith(route.contentType)) problems.push(`content-type ${res.headers.get("content-type")}, expected ${route.contentType}`);
    results.push({ route: route.path + (route.mode === "prod" ? "" : ` (${route.mode})`), width: "-", status: String(res.status), problems });
    return results;
  }

  for (const width of route.widths ?? WIDTHS) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: !!route.banner && width < 600 });
    const problems = [...statusProblem];
    let ignored = 0;
    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      const where = msg.location()?.url ?? "";
      if (DB_DOWN.test(msg.text()) || DB_DOWN.test(where) || /\/api\//.test(where)) return void ignored++;
      if (route.status === 404 && where === url && /status of 404/.test(msg.text())) return; // the expected 404 itself
      problems.push(`console: ${msg.text().slice(0, 200)}`);
    });
    page.on("pageerror", (e) => problems.push(`page error: ${e.message.slice(0, 200)}`));
    page.on("requestfailed", (r) => {
      if (DB_DOWN.test(r.url()) || r.failure()?.errorText === "net::ERR_ABORTED") return void ignored++;
      problems.push(`request failed: ${r.url()} (${r.failure()?.errorText})`);
    });
    page.on("response", (r) => {
      if (r.status() < 400) return;
      // API routes fail while the local database is down.
      if (DB_DOWN.test(r.url()) || (r.url().startsWith(base + "/api/") && r.status() >= 500)) return void ignored++;
      if (r.url() === url) return; // the page's own status is checked above
      problems.push(`HTTP ${r.status()}: ${r.url()}`);
    });

    await page.goto(url, { waitUntil: "networkidle", timeout: 60_000 });
    // Scroll to the end and back, so rows that load on scroll (and lazy images) are in.
    for (let i = 0; i < 60; i++) {
      const done = await page.evaluate(() => {
        window.scrollBy(0, window.innerHeight);
        return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      });
      await page.waitForTimeout(150);
      if (done) break;
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(500);
    const a = await page.evaluate(audit);
    if (a.overflow) problems.push(`horizontal overflow (${a.overflow})`);
    if (a.noAlt.length) problems.push(`img without alt: ${a.noAlt.slice(0, 4).join(", ")}${a.noAlt.length > 4 ? ` +${a.noAlt.length - 4}` : ""}`);
    if (a.unnamed.length) problems.push(`no accessible name: ${a.unnamed.slice(0, 4).join(", ")}${a.unnamed.length > 4 ? ` +${a.unnamed.length - 4}` : ""}`);
    if (a.h1 !== 1) problems.push(`${a.h1} h1 elements (expected 1)`);
    if (!a.title) problems.push("no <title> (the page's metadata failed)");
    if (route.mode === "prod" && a.drafts) problems.push(`${a.drafts} DRAFT pill(s) in production`);
    if (route.draft && !a.drafts) problems.push("expected a DRAFT pill, found none");
    if (a.footerGap) problems.push(`footer floats ${a.footerGap}px above the bottom of a short page`);
    if (route.fonts) problems.push(...(await page.evaluate(fontCheck)));
    await page.screenshot({ path: `${OUT}/${fileName(route.path, width, route.mode)}`, fullPage: true });
    if (route.hover && width === 1440) {
      // The hovered card: pointer over the first card, past the 350ms delay.
      const card = page.locator(route.hover).first();
      await card.scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
      await card.hover();
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${OUT}/${fileName(route.path, width, route.mode).replace(/\.png$/, "-hover.png")}` });
    }
    const shot = (suffix, opts = {}) =>
      page.screenshot({ path: `${OUT}/${fileName(route.path, width, route.mode).replace(/\.png$/, `-${suffix}.png`)}`, ...opts });
    if (route.lightbox) {
      try {
        await shot("top");
        await page.locator("#logs-heading").scrollIntoViewIfNeeded();
        await page.waitForTimeout(400);
        await shot("log");
        await page.locator("[data-log-photos] button").first().click();
        await page.locator("[data-lightbox]").waitFor({ timeout: 5000 });
        await page.waitForTimeout(800);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (over > 0) problems.push(`horizontal overflow with the lightbox open (${over}px)`);
        await shot("lightbox");
        await page.keyboard.press("Escape");
        await page.waitForTimeout(300);
        if (await page.locator("[data-lightbox]").count()) problems.push("Esc didn't close the lightbox");
      } catch (e) {
        problems.push(`lightbox: ${e.message.split("\n")[0]}`);
      }
    }
    if (route.banner) {
      try {
        const stage = page.locator(`${route.banner} [data-banner-stage]`);
        await stage.scrollIntoViewIfNeeded();
        if (width >= 600) await page.mouse.move(0, 0); // away from the timeline (earlier hovers left it anywhere)
        await page.waitForTimeout(800);
        const before = await stage.getAttribute("data-shown");
        await shot("banner");
        const item = page.locator(`${route.banner} [data-film-item="1"]`);
        if (width < 600) await item.tap();
        else await item.hover();
        await page.waitForTimeout(700);
        const after = await stage.getAttribute("data-shown");
        if (new URL(page.url()).pathname !== route.path) problems.push(`banner: the ${width < 600 ? "tap" : "hover"} left the page`);
        else if (!after || after === before) problems.push(`banner: ${width < 600 ? "tap" : "hover"} didn't switch the photo`);
        await shot("banner-switched");
      } catch (e) {
        problems.push(`banner: ${e.message.split("\n")[0]}`);
      }
    }
    if (route.article) {
      try {
        const toggle = await page.evaluate(() =>
          [...document.querySelectorAll("button, a, [role=group]")].some((el) =>
            /^(full|focus)$/i.test(el.textContent.trim()) || el.getAttribute("aria-label") === "Reading mode"));
        if (toggle) problems.push("a Full / Focus control is on the page");
        // The column: min(100% - 40px, clamp(640px, 58vw, 860px)).
        const col = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          const expected = Math.min(vw - 40, Math.max(640, Math.min(0.58 * window.innerWidth, 860)));
          return { got: document.querySelector("[data-story-column]").getBoundingClientRect().width, expected };
        });
        if (Math.abs(col.got - col.expected) > 2) problems.push(`column is ${col.got}px wide, expected ${Math.round(col.expected)}px`);
        else console.log(`  column at ${width}px: ${Math.round(col.got)}px`);
        // The opening: on a 1280×800 laptop and a 390×844 phone the story
        // starts above the bottom of the screen.
        const fold = { 1280: 800, 390: 844 }[width];
        if (fold) {
          await page.setViewportSize({ width, height: fold });
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
          await page.waitForTimeout(300);
          const top = await page.evaluate(() =>
            document.querySelector("[data-story-column] > header").nextElementSibling.querySelector("p").getBoundingClientRect().top);
          if (top >= fold) problems.push(`the story starts at ${Math.round(top)}px, below the ${width}×${fold} screen`);
          else console.log(`  story starts at ${Math.round(top)}px on ${width}×${fold}`);
          await shot("fold");
          await page.setViewportSize({ width, height: 900 });
          await page.waitForTimeout(200);
        }
        await shot("top");
        const aside = (await page.locator("[data-story-aside]").count()) ? page.locator("[data-story-aside]").first() : page.locator("[data-story-column] h2").nth(1);
        await aside.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
        await page.waitForTimeout(400);
        await shot("aside");
        await page.locator("#keep-exploring, [data-story-column] > :last-child").first().evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
        await page.waitForTimeout(400);
        await shot("end");
      } catch (e) {
        problems.push(`article: ${e.message.split("\n")[0]}`);
      }
    }
    if (route.films) await checkFilms(page, problems);
    if (route.trail && (width === 390 || width === 1440)) await checkTrail(page, base, url, width, shot, problems);
    if (route.trailStep !== undefined) await checkTrailStep(page, route.trailStep, shot, problems);
    if (route.noTrail && (await page.locator("[data-trail-button]").count())) problems.push("a Research trail button on an exploration without a trail");
    if (route.colors) {
      try {
        const n = await page.locator("[data-build-color]").count();
        if (n !== 6) problems.push(`build colours: ${n} banners, expected 6`);
        await page.locator("[data-build-swatches]").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
        await page.waitForTimeout(300);
        await shot("colors");
      } catch (e) {
        problems.push(`build colours: ${e.message.split("\n")[0]}`);
      }
    }
    if (route.question) {
      try {
        const q = page.locator("button[aria-controls^=q-]").first();
        await q.scrollIntoViewIfNeeded();
        await q.click();
        await page.mouse.move(0, 0);
        await page.waitForTimeout(400);
        if ((await q.getAttribute("aria-expanded")) !== "true") problems.push("the quick question didn't open");
        await page.locator(`[id="${(await q.getAttribute("aria-controls")).replace(/-panel$/, "")}"]`).locator("xpath=..").screenshot({ path: `${OUT}/${fileName(route.path, width, route.mode).replace(/\.png$/, "-question.png")}` });
      } catch (e) {
        problems.push(`question: ${e.message.split("\n")[0]}`);
      }
    }
    if (route.panel) {
      try {
        await checkPanel(page, route, width, shot, problems);
      } catch (e) {
        problems.push(`panel: ${e.message.split("\n")[0]}`);
      }
      await page.close();
      if (width >= 768) {
        const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
        const rm = await ctx.newPage();
        try {
          await rm.goto(url, { waitUntil: "networkidle", timeout: 60_000 });
          await rm.locator("[data-panel-tab]").click();
          await rm.waitForTimeout(400);
          if ((await panelState(rm)) !== "open") problems.push("reduced motion: the tab didn't open the panel");
          await rm.keyboard.press("Escape");
          await rm.waitForTimeout(400);
          if ((await panelState(rm)) !== null) problems.push("reduced motion: Esc didn't close the panel");
        } catch (e) {
          problems.push(`reduced motion: ${e.message.split("\n")[0]}`);
        }
        await ctx.close();
      }
    } else await page.close();
    results.push({ route: route.path + (route.mode === "prod" ? "" : ` (${route.mode})`), width, status: String(res.status), problems, ignored });
  }
  return results;
}

async function main() {
  step("Content validation", "node", ["scripts/validate-content.js"]);
  step("Slug clash check", "node", ["scripts/check-slug-clash.js"]);
  step("Type check", "npx", ["tsc", "--noEmit"]);
  step("Build", "npx", ["next", "build"], envFor("prod"));

  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
  const results = [];

  // Production first; `next dev` rewrites .next, so it runs second; the
  // preview build (VERCEL_ENV=preview) last, with its own build.
  for (const mode of ["prod", "dev", "preview"]) {
    const routes = ROUTES.filter((r) => r.mode === mode);
    if (!routes.length) continue;
    if (mode === "preview") step("Build (preview: drafts shown)", "npx", ["next", "build"], envFor(mode));
    process.stdout.write(`\n▶ Checking ${routes.length} route(s) on ${mode === "dev" ? "next dev" : `next start (${mode})`}\n`);
    const server = await startServer(mode);
    try {
      for (const route of routes) {
        try {
          results.push(...(await checkRoute(browser, server.base, route)));
        } catch (e) {
          results.push({ route: route.path, width: "-", status: "error", problems: [e.message.split("\n")[0]] });
        }
      }
    } finally {
      server.stop();
    }
  }
  await browser.close();

  const rows = results.map((r) => ({
    Route: r.route,
    Width: r.width,
    Status: r.status,
    Result: r.problems.length ? "FAIL" : "pass",
    "DB-down noise": r.ignored ?? "",
  }));
  console.log("");
  console.table(rows);
  const failed = results.filter((r) => r.problems.length);
  for (const f of failed) {
    console.log(`\n✖ ${f.route} @ ${f.width}`);
    for (const p of f.problems) console.log(`   - ${p}`);
  }
  console.log(failed.length ? `\n${failed.length} check(s) failed.` : `\nAll ${results.length} checks passed. Screenshots in ${OUT}/.`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
