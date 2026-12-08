# Beyond Why website: working notes for Claude

Decisions for the Explorations + Builds rebuild. Update this file whenever a
decision is made. Items under "Open decisions" need Madhav's answer before any
code depends on them.

## How we work

- A separate Claude (the overseer) plans each step and reviews the result.
  Claude Code builds one step per prompt, on its own branch, and reports back.
- Never force-push, rewrite history, delete branches, or commit secrets.
- Never run migrations or data scripts against the production database.
- Stop and report when something doesn't match what a prompt expects.
- Every step ends with `npm run verify` passing (content validation, tsc,
  build, then every route in `scripts/verify.mjs` at 390 and 1440 px:
  status, console/page errors, failed requests, overflow, alt text,
  accessible names, one h1; screenshots in `.verify/`). Add the step's
  routes to its list, then compare the screenshots with the reference and
  report the differences.
- Few commits, made at checkpoints, with short plain messages. Minimal code
  comments: only where something isn't obvious, never tutorial-style.

## Repo and branches

- Repo: Beyond-Why/bw_deploy. Vercel serves beyondwhy.org from it.
- `main` = the live site. Only urgent fixes go there; they get merged into `v2`.
- Tag `v1-live` = the commit that was live when the rebuild started (9045182).
- `v2` = the rebuild (integration branch). Each step is a branch `v2-<step>`
  (dash, not slash: git can't have both `v2` and `v2/<step>`), cut from the
  latest `v2` and merged into `v2` after review. `v2` replaces `main` in one
  switch-over before 31 January 2027.
- `wip/local-2026-11-07` = a safety snapshot; it is identical to main.
- The older repo bangadmadhav/bw_website is NOT part of this. Nothing in it
  moves into v2 unless a prompt says so.

## Stack (fixed)

- Next.js 15 App Router, React 19, TypeScript. Node 22.
- CSS Modules; design tokens in `src/app/globals.css`. No Tailwind.
- Content is MDX on the filesystem (`gray-matter` + `next-mdx-remote/rsc`).
- Drizzle + Supabase (Postgres + Auth). Likes, bookmarks, reading progress,
  comments and polls already work: reuse them, don't rebuild them.
- One new dependency allowed: `@xyflow/react` (React Flow, MIT), loaded only
  on the exploration trail view via `next/dynamic`, with `@dagrejs/dagre`
  (MIT) for its layout (step 6's brief), in the same lazy chunk.

## Visual rules (keep)

- Dark theme only (decided 1 Dec). The existing blue accent stays as it is.
- Accent rule (3 Dec): the blue accent appears only on the milestone star,
  links, focus rings and active/selected states. Topic labels and kickers
  on cards, banners and page headers are grey.
- Interactive text underlines on hover.
- Status pills are hairline (1px border, no fill).
- Fonts: DM Serif Display (titles), Lora (reading), Inter (UI).
  Self-hosted with next/font/local from `src/fonts/` (Latin woff2 files
  plus their OFL licences); the build never fetches from Google. Family
  names come from the consts in layout.tsx (`inter`, `lora`,
  `dmSerifDisplay`). Every `var(--font-*)` falls back to those families,
  because one Vercel build (8 Dec) put a Google-font class on <html> that
  its CSS didn't define and all UI text fell to Lora. Verify's `fonts`
  check catches that on home, an exploration and a build.
- **The design spec is `docs/design/v2/README.md`**, with static mock-ups in
  `docs/design/v2/reference/`. Build from those. Components, token mapping,
  icons, the timeline and the home feed rules are all there.
- Design canvases (for Madhav; Claude Code can't open them):
  - Combined direction: claude.ai/artifact/WZ1B3pwFVpw8mZMN4Gzaia
  - Baseline: claude.ai/artifact/8aMtc7uECQ42TMHANq12k1 (still the reference
    for the trail canvas, /builds and /builds/[slug])
  - Where Madhav's brief and a mock-up differ, the brief wins (e.g. the
    current hero stays exactly as it is).
- Content cards sit on the page with no box; tools and grouped lists sit on
  surfaces (tiles, polls, the quick-questions list, source cards).
- Trail marks under cards: **icon counts** (option A). The old row of dots
  is not used anywhere.
- Icons: the custom set in `src/components/icons/iconPaths.ts`, one `<Icon>`
  component, no icon library.
- Timelines (builds): a star for a milestone, a circle for a log, on one
  solid line. Only what has happened appears; what's next is the countdown
  text only.
- Say "All", not "For you", until there is real personalisation.

## Scope and deadline

- Launch in December 2026 (moved up from 31 January 2027). Shipping beats
  polishing: launch, then a short bug-fix window, no redesigns after launch.
  The blue accent is final. Anything outside the December scope waits for
  January.
- On the site: Explorations and Builds only.
- Not now, but nothing may block them later: readers adding references,
  member trails, AI lenses, sandboxes, missions. Concretely: steps and
  resources have stable ids, and trail data can take extra layers later.

## Content model

- Deep Dives -> Explorations. Insight Cards -> retired (code removed).
  Builder Logs -> Builds.
- An exploration is a folder `src/content/explorations/<slug>/`:
  - `log.md`: written by hand while learning, one line per step.
  - `index.mdx`: the story view, frontmatter `id` = permanent UUID.
  - `trail.json`: generated by `npm run trail -- <path>/log.md`
    (`scripts/log-to-trail.js`). Never edit by hand except `layout`.
- `src/lib/trail.ts` is the source of truth for the trail shape:
  step kinds `question | source | deadEnd | insight | experiment | now | openThread`;
  link labels `led me to | went deeper | contradicted | tested in | so I think | opened | reframed`.
  Steps are numbered from 1 and never renumbered after publishing.
  `summary.sources` counts dead-end sources too.
- Format guide: `docs/trail-format.md`. Test fixture:
  `scripts/fixtures/sample-trail/`.
- Resources come from each trail's `resources[]` (deduped by `key`).
  `/resources/[id]` pages are built from all trails at build time; no
  database table until stage 2. URL id from key:
  `youtube:X` -> `youtube-X`, `isbn:X` -> `isbn-X`, `arxiv:X` -> `arxiv-X`
  (`/` and `.` become `-`), `note:X` -> `note-X`, and `doi:`/`url:` ->
  `doi-`/`web-` + the first 10 hex characters of sha1(key).
- A build is a folder `src/content/builds/<slug>/`: `index.mdx` (overview,
  milestones with dates, parts, files) plus `logs/NN-<slug>.mdx`
  (dated logs with expected / happened / broke), linking exploration slugs.
- Every content entity keeps a permanent UUID `id` in frontmatter
  (`scripts/validate-content.js` enforces it).

### Frontmatter (enforced by `scripts/validate-content.js`)

Dates are `YYYY-MM-DD`. Any entity can set `draft: true`: shown in dev and
on Vercel preview deployments (`VERCEL_ENV=preview`), with a hairline DRAFT
pill on banners and page headers and a small DRAFT badge in the top-left
corner of card thumbnails (feed, hover card, panel rows, Keep
exploring); never shown in production (`VERCEL_ENV=production`). Drafts are never in the sitemap, never get a
share image or JSON-LD, and are noindex, in every environment. Published
content may not link to a draft.

- Exploration `src/content/explorations/<slug>/index.mdx` (+ `log.md`,
  `trail.json`; a missing `trail.json` means story-only for now):
  - required: `id` (UUID), `title` (the question), `topic` (a slug in
    `src/content/topics.json`), `teaser` (one line for cards and the hover
    card), `published`.
  - optional: `description`, `updated`, `thumbnail` + `thumbnailAlt`,
    `motif` (path|orbit|arm|swarm|field|fork|spin|level|wave|latch) +
    `tone` (peri|sand|sage|clay), `draft`, `redirectFrom` (list of old
    paths starting with `/`, anchors allowed), `seoTitle`, `keywords`,
    `hero` + `heroAlt`, `heroFocus` (the band's crop, a CSS position
    like "50% 30%"), `tint` (`#rrggbb`).
  - images (`thumbnail`, `hero`): a file name in
    `public/explorations/<slug>/` or a path from `public/`. Thumbnails are
    designed like YouTube thumbnails (16:9, 1280×720, short text on them).
    Validation checks both files exist, that the thumbnail is 16:9
    (error), and warns under 1280×720. The hero can be any shape (it is
    cropped to fit). The Field's thumbnail is a 1600×900 crop of its
    iron-filings photo; its `hero` keeps the pylon, so the homepage hero
    is unchanged.
  - card art: `thumbnail` if set (cards, the hover card, the panel rows,
    quick-question cards, New this week), else `motif` + `tone`, else both
    picked from an FNV-1a hash of the slug (deterministic, never random).
  - hover card (8 Dec): a photo card stands on its own thumbnail, blurred,
    with the sharp image across the top and a dark wash under the text
    (4.5:1 on any image); the blurred copy loads only on hover. A
    frontmatter `tint` replaces the blur with that colour. Motif-art cards
    keep their tone. (The dominant-colour tint is gone.)
  - the exploration page's hero and the homepage hero: `hero`, else the
    thumbnail (else the motif art on its tone on the exploration page).
    On the exploration page it is a full-width band (220px on phones to
    340px from 1280px) fading into the page; the column overlaps it by
    40px to 150px, so the story starts above the fold on a 1280×800
    laptop (verify checks this at 1280×800 and 390×844). The share
    image (og:image) is the thumbnail at 1280×720 when there is one, else
    the drawn card.
  - minutes: from the story's word count (200 words a minute).
- Build `src/content/builds/<slug>/index.mdx`:
  - required: `id`, `number` (1, 2, ...; unique), `title`, `topic`,
    `status` (active|paused|shipped|planned), `description`, `started`,
    `milestones: [{ title, date, done }]`,
    `explorations: [slugs]`.
  - optional: `parts: [{ name, qty, note?, url? }]`,
    `files: [{ label, href }]`, `thumbnail`/`motif`/`tone`, `draft`,
    `color` (teal|oxblood|indigo|ochre|moss|plum, or a dark `#rrggbb`;
    values in `src/lib/build-colors.json`): the homepage banner's glow,
    the tint under the build page hero and a faint wash at the top of
    the build page. Unset keeps the default look; no build sets one yet.
    Validation rejects unknown names, bad hex and colours where text
    would fall under 4.5:1 (muted text is lighter on a colour).
  - `explorations` feeds "The build this feeds" on exploration pages.
  - media (thumbnail, log photos) lives in `public/builds/<slug>/`.
- Build log `src/content/builds/<slug>/logs/NN-<slug>.mdx` (NN unique per
  build; the MDX body is the full log; its first sentence is the banner
  caption, so don't open with a note):
  - required: `id`, `title`, `date`.
  - optional: `expected`, `happened`, `broke` (one quiet grey line), `video`
    (a file path or a YouTube URL, Shorts included), `explorations`,
    `draft`,
    `photos` (a list of file names in `public/builds/<slug>/`, or
    `{ src, alt }`; validation checks each file exists),
    `refs` ("Worth a look": an exploration slug, a resource key that some
    trail has, or `{ key, title, type?, url? }` for a resource no trail
    has; keys `youtube: url: isbn: doi: arxiv: note:`; validation checks
    slugs and trail keys exist).
- Quick question `src/content/questions/<slug>.md`:
  - required: `id`, `question`, `hook` (2-3 lines; must not answer the
    question), `links` (1-3 of `{ type: exploration|build|step, slug, step? }`;
    `step` only with type `step`), `published`.
  - optional: `draft`.
- `src/content/topics.json`: `[{ "slug", "label", "trailHeading" }]`
  (the card's trail-taste heading, e.g. physics "What I chased"). An
  exploration's optional `trailHeading` overrides it.
- `src/content/curation/homepage.mdx`: `hero` (a published exploration
  slug). Validated.

### Story MDX (an exploration's `index.mdx`)

- `<TrailStep n={4} />` is an invisible anchor (`id="trail-step-4"`).
  `<DeadEnd n={4} />`, `<Experiment n={4} />` and `<Insight n={4} />` are
  quiet asides drawn from trail.json (thin left rule, small grey label, no
  step numbers) with the same anchor id. Each on its own line, blank lines
  around it; validation checks the step exists and is the right kind.
- `<Step n="1">text</Step>` is the old numbered instruction (a self-closing
  `<Step n={4} />` fails validation).
- Every link to a trail step goes to `/<slug>#trail-step-N`
  (`trailStepHref` in `src/lib/explore.ts`), which opens the trail canvas
  with that step selected. On an exploration without a trail it scrolls
  to the anchor.
- `<Episode n={1}>Title</Episode>`: an h2 with `id="episode-1"` (the Deep
  Dive's old episode URLs redirect to these anchors).
- Story MDX is compiled with `blockJS: false` (`storyMdxOptions`) so
  `n={4}` survives; it is the repo's own content, never user input.
- Interactive components live in `src/content/explorations/<slug>/interactive/`
  (registered in `src/lib/interactiveComponents.ts`); media in
  `public/explorations/<slug>/`.

### Loaders (`src/lib/loaders/`)

`getExplorations`, `getExploration(slug)`, `getBuilds`, `getBuild(slug)`,
`getQuestions`, `getTopics`, `getResources`, `getResource(id)`,
`getClips` (experiment steps + build logs with a `video`), `getCuration`,
`getOpenThreads`. `adapters.ts` turns their output into the UI kit's prop
types (`toExplorationCard`, `toQuickQuestions`, `toClipCard`,
`toSourceCard`, `toOpenThread`, `toBuildData`). `/dev/content` shows all of
it (dev only).

## Routes

- Everything lives on the homepage; there are no list pages. Explorations
  and builds both live at `/<slug>` (one route, `src/app/[slug]`, resolves
  either), plus `/resources/[id]`. The research trail is an overlay on
  the exploration page (`#trail`, `#trail-step-N`), not a route.
- Reserved slugs (`scripts/reserved-slugs.js`): every top-level segment in
  `src/app` (folders and metadata files such as robots, sitemap,
  opengraph-image), the first segment of every redirect source (the old
  sections below and each `redirectFrom`), every top-level name in
  `public/`, and `_next` / `_vercel`. Validation fails if an exploration
  or build slug is reserved or used by both (`npm run verify` checks this
  against `scripts/fixtures/slug-clash/`).
- Permanent redirects (308): `/explore/<slug>` and `/builds/<slug>` ->
  `/<slug>`, and `/<slug>?view=trail` and `/explore/<slug>?view=trail` ->
  `/<slug>#trail` (which opens the canvas) in `src/middleware.ts`; each exploration's
  `redirectFrom` -> `/<slug>` with its anchor (the Deep Dive's episode URLs
  land on `#episode-N`); `/explore` -> `/`, `/builds` -> `/#builds`, and
  `/deep-dives/**`, `/builder-log/**`, `/insight-cards/**` -> `/`. The
  config ones are generated in `scripts/content-routes.js` (production
  only; dev serves the old pages), which also 404s any other single
  top-level name, unknown paths under a slug, and unknown resource ids.
- Nav: logo and Log in only (plus the compass on phones on exploration
  pages). No topic filter for now.
- Engagement on explorations and builds: likes, bookmarks, reading progress
  and comments keyed by the content UUID with content type `exploration` /
  `build`; `series_id` holds the slug (no migration). The cards' save
  button is a bookmark of type `exploration`: on the hovered card for
  pointer devices, at the end of the meta line on touch devices.
- Dates: "today", "3 days ago", "New this week" and the countdown use
  Asia/Kolkata (`src/lib/today.ts`).

## Homepage (decided 1 Dec): fixed order, no randomness

1. Hero, unchanged in look, pointed at the exploration in
   `curation/homepage.mdx` (`the-field-that-powers-the-world`).
2. "Quick questions" + "New this week" (skipped under 2 published
   questions).
3. "Most popular": one row of the 4/3/2-column grid (2 stacked on phones),
   by likes plus readers with progress, else the newest; hidden under 4.
4. The newest build banner (`id="builds"`).
5. One row of cards.
6. Clips carousel ("Clips"; 5 at a time with arrows on desktop, swipe on
   phones; 10 clips in production, 1 in dev and on previews).
7. Two rows. 8. The next build.
9. Repeat: two rows, next build, two rows, next Clips carousel (the next 10
   unused clips, newest first; a later carousel needs 5 or more, else its
   slot is skipped). Empty slots are skipped; then card rows only,
   loading on scroll until every published exploration has appeared.
   Builds left over when the rows run out go at the end.

Rules: nothing appears twice (the hero, New this week and Most popular are
excluded from the rows); a skipped block leaves no gap; blocks 40px apart.
In dev and on previews the server logs the order ("Homepage order (date):
..."). BuildBanner: no forced height, padding 64px / 40px (phone), 64px
fades; its timeline runs newest first; only its logs and "Follow the
build" are links.

Footer on every page: "© 2026 Beyond Why", Privacy, Terms, YouTube, X,
Instagram (social URLs in `src/lib/social.ts`; "TODO" until given). On short
pages it sits at the bottom of the screen.

Cards (3 Dec): exploration cards are YouTube style: no border or box, only
the thumbnail is rounded, 18px title (two lines), the whole meta line grey.
Clip cards are tall 9:16 thumbnails, no border, title and a grey meta line
underneath.

Off the homepage for now (components and loaders kept, unused): the
right-now strip (NowStrip), TopicPills and `?topic=`, "Sources worth your
time", EdgeOfMap, rotating row headings. Dark theme only; no kit wording.

## Known state (from the 7 Nov audit)

- The two bugs first reported (MDXComponents.tsx:24 type error, cardMotif.ts
  hydration warning) belong to the old bw_website repo. bw_deploy builds and
  type-checks cleanly. `cardMotif.ts` (unrounded floats) was deleted with
  Insight Cards in v2-launch.
- Vercel (checked 5 Dec): project `beyond-why/bw_deploy`; every env var
  is set for "Production and Preview", so previews use the production
  Supabase. Anything done on a preview while signed in is real data.
  `beyondwhy.org` redirects to `www.beyondwhy.org` (see Open decisions).
- Local dev uses a local Supabase at 127.0.0.1:5432, which must be running for
  likes/comments to work.
- Drizzle snapshots for 0005 and 0013 are missing (hand-written SQL).
  `drizzle-kit generate` diffs against the latest snapshot (0014), so this is
  harmless; don't regenerate old migrations.

## Decided

- Trail marks: icon counts (option A).
- Scope: everything in the design spec, minus the December cut list under
  "Open decisions" once Madhav approves it.
- Most Popular: ranked by likes plus readers with reading progress; if the
  database is unreachable or fewer than 4 explorations have any engagement,
  fall back to the hand-picked list in `src/content/curation/homepage.mdx`.
  (Superseded 1 Dec: one row, falling back to the newest; see "Homepage".)
- The Deep Dive "The Field That Powers the World" (4 episodes) becomes ONE
  exploration. It keeps the slug `the-field-that-powers-the-world`, so it
  lives at `/the-field-that-powers-the-world`. The series page and
  all four episode URLs redirect there (each episode to the matching section
  anchor of the story). Its interactive components (FieldSlider, LoopVideo)
  and videos move with it. Madhav writes its `log.md` after the fact,
  because it predates the trail format.
- Quick Questions are authored by Madhav (`src/content/questions/`), live on
  the home page only, and expand in place with a hook and "Find out in"
  links to explorations, builds or trail steps. They never answer the
  question. Off-site questions wait for the community feature.
- "Clips" (decided 1 Dec; was "Tried it myself" / "On the bench") is not a
  content type: it shows experiment steps from trails and short build-log
  clips, often YouTube Shorts. On the homepage, Clips carousels need 10 or
  more items with a video in production (`CLIPS_MIN`), 1 in dev and on
  previews.
- Madhav is starting a personal YouTube channel (drone build series,
  Shorts from experiments). YouTube URLs can be used as experiment media
  and build-log `video`.
- Build 01 is the ESP32 phone-controlled drone. Milestones: board ordered
  22 Nov 2026, board alive 7 Dec, first hover 20 Dec, design frozen 31 Dec,
  version 1.1 on 28 Feb 2027 (kit milestones removed 1 Dec). Logs
  stay sample text (draft) until Madhav's real ones arrive. Until then the
  sample has 7 logs, Unsplash photos (credits in
  `public/builds/esp32-drone/CREDITS.md`) and one extra milestone,
  "SAMPLE: Firmware flashed" (30 Nov): remove both with the real logs.
- Local development and Vercel previews will share one staging Supabase
  project (no Docker needed). Production is never touched from v2.
- Decided 1 Dec 2026:
  - Dark theme only. No light theme, no toggle. The light token values stay
    in globals.css, but nothing is built or checked for them.
  - No kit anywhere on the site until the marketplace (March-April 2027):
    no kit field in the build schema, no kit button or wording on
    BuildBanner or the build page, no kit milestones on Build 01.
    Version 1.1 (28 Feb) stays.
  - Timelines use two marks only: a star for a milestone and a circle for a
    log, on one solid line. No rings, no dashed future, no "planned"
    points. Only things that have happened appear; what's next is shown
    only by the countdown text.
  - No migrations and no schema changes in December: production is the one
    live Supabase project and there is no staging database. If something
    would need one, stop and report. Engagement tables store
    `content_type` as plain text, so new content types are fine.

## Approved 3 Dec (later steps build these; details in docs/design/v2/README.md)

Built in v2-build: the build page and the build banner (below). Built in
v2-panel: the side panel (Discussion on builds, Explore | Discussion on
explorations, the phone sheet); comments live only there now. Built in
v2-polish (reference/polish-options.html, option A in all three): the
banner timeline (photos hang from their dots), the tinted hover card, the
open quick question; the panel is 440px with YouTube-sized content and
opens on Discussion when Explore has fewer than 2 items. Built in
v2-explore: the exploration page (one fluid 640–860px column) and the `/<slug>`
URLs with their redirects and reserved names. Answers to
the v2-cards questions (3 Dec):
- The hover card's "N questions still open" goes grey; motif art keeps its
  blue stroke; the "What happened" box is gone (ExpectedHappened removed).
- The trail canvas is in December scope. React Flow is never in the initial
  bundle: it loads after the story has rendered (idle) or on hover/focus of
  the Research trail button (step 5).
- Step links are `/<slug>#trail-step-N` (built in v2-explore; step 6
  makes them open the overlay on that node).
- `<TrailStep n>` stays in the story as an invisible anchor; the visible
  trail rail beside the story goes (step 4). A node with no anchor in the
  story hides "Read this part of the story".
- Build logs: `expected` / `happened` optional; the build-level
  `explorations` field stays; per-log `refs:` are extra and validated.
- One discussion per build for now (per-log tagging in January).
- A link to a hidden `#log-NN` opens "Show earlier logs" up to it.

- Build page: full-width thumbnail fading into the page under the header;
  per-log `photos:` (1 beside the text, 2 side by side, 3+ as a row of three
  with "+N"; lightbox); "expected / happened" optional, one grey line;
  per-log `refs:` (trail keys + exploration slugs) in a right margin, pills
  under the log below 1200px; no kit or shop links; "Questions this build
  raised" removed (its explorations become refs); comments only in the side
  panel ("Open discussion · N" ends each log); newest 5 logs, then "Show
  earlier logs" (+5); milestones always show.
- Build banner: left 01, kicker, live dot + "Updated N days ago", title,
  subtitle, countdown, Follow the build; right a big photo with caption
  (newest log); below, a timeline of the newest 4 logs with photos (small
  photos with dots, milestones as blue stars, current log outlined white).
  Hover (tap on phones) switches the big photo; click opens the log.
  Fallback photo: the previous log's, then the build thumbnail.
- Side panel (builds and explorations): a vertical tab on the right edge
  that morphs into a 400px overlay panel (~250ms; plain fade with reduced
  motion); page dims, nothing reflows; ✕ / Esc / click outside closes,
  focus returns to the tab; URL `#discussion` / `#explore`. Builds:
  Discussion only; explorations: Explore | Discussion. Phones: a bottom
  sheet from the comment button (and a navbar compass on explorations).
- URLs: explorations and builds both live at `/<slug>`; `/explore/<slug>`
  and `/builds/<slug>` redirect (308). Validation stops slug clashes with
  each other and with app routes.
- Exploration page: a single fluid column, 640–860px (kicker, title, teaser as
  subtitle, author line, an action bar with like / comment / save / share
  and "Research trail", hero image, story). The Full | Focus pill and the
  counts row are removed; the story never narrates the trail. Explore tab:
  "The build this feeds", then "Keep exploring" compact cards.
- Research trail (built in v2-trail): a full-screen canvas over everything, no page load (data
  ships with the page; canvas code preloads after the story renders); drag,
  zoom, fit; labelled edges; dashed dead ends; accent border on "now"; a
  node details panel with "Read this part of the story"; open threads
  branch to "Unexplored · your turn" nodes; ideas not chased are grey
  dashed stubs. Reader questions on open threads are `ask:` on `O` lines
  (repeatable, one node each; `docs/trail-format.md`). Layout is dagre,
  left to right; `layout` in trail.json is ignored for now. Phones start
  on the question at a readable zoom rather than fitting the whole trail.

## Build order

Each step is one branch, reviewed before the next starts.

1. `v2-foundation`: CLAUDE.md, trail tooling, repo hygiene.
2. `v2-ui-kit`: tokens, Icon, and every component in the design spec on a
   dev-only page (`/dev/kit`), with sample data. No real pages change.
3. `v2-content-model`: loaders for explorations, builds and resources;
   validation; draft sample content.
4. `v2-routes`: /explore, /explore/[slug] (story view), /builds,
   /builds/[slug], /resources/[id], redirects, sitemap, share images.
5. `v2-home`: the new homepage.
6. `v2-trail`: the React Flow trail canvas (a bottom sheet for details on phones).
7. `v2-launch` (done 5 Dec, replaced v2-cleanup): engagement aliases,
   profile tabs, dead code removed, launch checks, LAUNCH.md. See
   "Launch prep" below.
8. `v2-polls` (January): edge-of-map votes, guess first, the build prediction.
9. `v2-data`: re-key engagement rows (needs Madhav's OK and a staging
   database first).

## Launch prep (v2-launch, 5 Dec)

- December cut list (decided): the trail canvas is in; polls, readers'
  references, member trails, AI lenses, sandboxes and missions wait for
  January or later; every home section hides itself without enough items.
- Old engagement, read-time only: `src/lib/engagementAliases.ts` maps old
  keys to an exploration slug. The Field counts `series`
  `deep-dives/the-field-that-powers-the-world` and `episode`
  `deep-dives/the-field-that-powers-the-world/episode_1..4`. Like, save,
  progress and comment reads include them (likes and saves count distinct
  readers; progress takes the furthest). Unlike / unsave also removes the
  reader's own old row. New writes use only `exploration` / `build`: the
  likes, bookmarks, reading-progress and comments APIs reject other
  types, and a reply to an old comment is filed under the new key.
  `scripts/alias-counts.sql` counts the rows (read-only).
- Profile: tabs Saved and Reading (compact rows, progress bar). Recent
  comments, Continue reading and the old per-type tabs are gone;
  `/bookmarks` redirects to the profile.
- Removed: the Deep Dive, Builder Log and Insight Card routes, components,
  loaders (`src/lib/content.ts`), styles, icons and docs; the Full/Focus
  toggle (ModeToggleBtn); the Builder Log MDX components Entry and Lesson;
  the demo fonts in `public/fonts` (personal-use licence, unreferenced).
  The action bar moved to `src/components/reading/ActionBar.tsx` and the
  story's prose styles to `Prose.module.css`. Redirects stay.
- 404: a designed dead-end page (`src/app/not-found.tsx`); unknown
  top-level names with a dot now 404 too (they used to answer 200).
- Icons: `src/app/favicon.ico` and `apple-icon.png` (from the light
  favicon logo on the page background).
- `LAUNCH.md` at the repo root is Madhav's launch-day checklist.

## Open decisions

- [ ] Engagement keys: re-key the old rows in the database (step 9)? Not
      needed for launch: since v2-launch they are read through aliases
      (see "Launch prep"), with the same rules (one like per reader, all
      comments kept with their episode tag, the furthest progress wins).
- [ ] Build 01 (the drone): real logs from Madhav.
- [ ] Primary domain: today `beyondwhy.org` redirects to `www`, while
      canonical URLs, the sitemap and share images use
      `https://beyondwhy.org`. Make the apex primary in Vercel, or set
      `NEXT_PUBLIC_SITE_URL` to the www URL (LAUNCH.md, section 4).
- [ ] A staging Supabase project for local dev and Vercel previews (Madhav
      creates it; Claude Code then runs the migrations against it).
- [ ] Node 22 on Madhav's machine (it has Node 20; engines says 22.x).
