# Beyond Why v2: design spec

This is what to build from. The pictures are in `reference/`: open the HTML
files in a browser (they're static mock-ups, not app code). Swap
`theme-dark` for `theme-light` on the root div to see the light theme.

| File | Shows |
|---|---|
| `reference/home-desktop.html` | Desktop home, top to bottom, including one card's hover card |
| `reference/home-phone.html` | Phone: home, the feed with the tab bar, and an exploration page |
| `reference/icons.html` | The icon set and the timeline |
| `reference/marks.html` | Trail-mark options. **A (icon counts) is chosen.** |

The original baseline mock-ups (claude.ai/artifact/8aMtc7uECQ42TMHANq12k1)
still apply to pages not drawn here: the trail canvas, /builds and
/builds/[slug]. Where Madhav's brief and a mock-up differ, the brief wins.
The current hero stays exactly as it is.

## Principles

1. **Content cards sit on the page; tools sit on surfaces.** Exploration cards
   have no box (a YouTube-style grid). Tiles, polls, the quick-questions list,
   source cards and the hover card sit on `--bg-surface` / `--bg-elevated`
   with a 1px border.
2. Serif (DM Serif Display) for every title and question, Lora for reading
   text and notes, Inter for UI. No other fonts.
3. Interactive text underlines on hover (1px, offset 4px). Buttons don't.
4. Status pills are hairline: 1px border in `currentColor`, no fill.
5. Every tap target is at least 44 × 44px. No emoji anywhere.
6. Both themes, always. Every colour comes from a token.
7. Small labels (kickers, dates, "Next milestone") are 10.5–11.5px Inter 600,
   uppercase, letter-spacing .12em, in `--text-muted`.
8. **Accent rule (3 Dec).** The blue accent appears only on the milestone
   star, links, focus rings and active/selected states. Topic labels and
   kickers ("BUILD · ROBOTICS", "PHYSICS · 1 MIN") on cards, banners and page
   headers are grey.

## Tokens: mock-up name → globals.css

| Mock-up | Use | Notes |
|---|---|---|
| `--bg` | `--bg-primary` | |
| `--surface` | `--bg-surface` | |
| `--raised` | `--bg-elevated` | hover card, polls, chips |
| `--ink` / `--ink2` / `--muted` | `--text-primary` / `--text-secondary` / `--text-muted` | |
| `--line` / `--line2` | `--border-subtle` / `--border-medium` | |
| `--accent` / `--accent-strong` | `--accent` / `--accent-strong` | don't change their values |
| small accent text (links, selected states) | **new: `--accent-text`** | dark = `--accent`, light = `--accent-hover`; passes 4.5:1 on cream. Not for kickers or topic labels (accent rule) |
| `--accent-soft` | `--accent-light` | |
| `--green` | `--status-complete` | "Active build" pill, "Build 01" label. The status tokens were swapped between themes; every status colour must reach 4.5:1 on `--bg-primary` and `--bg-band` |
| `--band` | **new: `--bg-band`** | dark `#15140F`, light `#EFE6DA`; build banner only |
| `--t-peri/sand/sage/clay` | **new: `--tone-peri` etc.** | thumbnail backgrounds for motif art; values in the reference files |

## Icons

- `src/components/icons/iconPaths.ts` holds the whole set (36 icons plus the
  timeline star), exported from the icon board. Don't redraw them.
- Build one `<Icon name size label? />` component: `svg viewBox="0 0 24 24"`,
  `fill="none" stroke="currentColor" stroke-width="1.75"
  stroke-linecap="round" stroke-linejoin="round"`; elements with `data-fill`
  get `fill: currentColor; stroke: none`. At 40px and up use stroke 1.4.
  `aria-hidden` unless `label` is given (then `role="img"` + `aria-label`).
- Sizes: 14–16 in meta lines, 20 in buttons and the tab bar, 24+ beside headings.
- Insight is a light bulb. The star means only "important" on a timeline.
- Dead end is a line that stops at a wall (`M3 12h9.5` + `M16 5.5v13`).
- Also in the set: `act-chevron` (dropdowns). The theme icons and
  `build-kit` were removed in v2-launch (dark only; no kit until the
  marketplace); the old `DeepDiveIcon`, `InsightCardIcon` and
  `BuilderLogIcon` are gone.

## Components

Each one is built once, in the UI kit step, and reused everywhere.

### TrailCounts (option A)
One line under a card title: `[source] 9  [dead end] 1  [experiment] 1  [open] 3 open`.
- Data: `trail.summary`. Sources always shown; dead ends, experiments and
  open threads only when > 0. Open threads in `--accent-text` with the word
  "open". No trail.json yet: render nothing.
- Icons 14px in `--text-muted`, numbers 13px Inter 500 in `--text-secondary`.
- Visually hidden words after each number ("sources", "dead end"...) for
  screen readers. On the exploration page header the words are visible
  ("9 sources", "1 dead end").

### ExplorationCard (reference/card.html, decided 1 Dec, YouTube style 3 Dec)
- Resting: no border or box; only the 16:9 thumbnail has rounded corners
  (radius 12, no border; the image, else motif art on its tone). The serif
  title at 18px (two lines at most), and one meta line, all in
  `--text-muted`: "Electronics · 7 min read · 3 weeks ago" (the topic label
  in sentence case, not blue). No trail counts on cards.
- Grid: 3 per row from 900px, 2 from 560px, 1 on phones. Most Popular's
  four use a 4-up grid (4 across from 1200px, 2 × 2 below).
- Hovered (pointer devices only, after 350ms; also on keyboard focus): the
  card lifts into a taller card (no grey border: a soft shadow and a 1px
  very faint outline) holding the thumbnail with a square save button on
  its top-right corner, the title, the meta line, the teaser (about 4
  clear lines, then a fade), then the trail taste.
  - Photo cards (built in v2-hover, 8 Dec): the background is the card's
    own thumbnail, blurred (cover, `blur(38px) saturate(1.3)
    brightness(.55)`, overscanned 48px so no soft edge shows). The sharp
    thumbnail runs full width across the top, 16:9, no padding or radius,
    its bottom 40% fading into the blur. A dark gradient (from 28% down,
    reaching 0.86 by 45%) keeps every line of text at 4.5:1 or more, even
    on the iron filings. Text sits straight on it. The blurred copy (a
    small image) is only downloaded and drawn while the card is open.
  - Motif-art cards, and photo cards with a frontmatter `tint`: the
    background takes the tone (or the tint) and fades to dark
    (reference/polish-options.html, option A).
- The whole card, resting and hovered, is one link to the story. The save
  button is the only other control.
- Trail taste: a heading (the topic's `trailHeading` in topics.json, or the
  exploration's own `trailHeading`), then up to 3 turns joined by a thin
  line: dead ends first, then experiments, then sources (never the
  question, an insight, "now" or an open thread), shown in trail order.
  Marks: dead end a dashed circle, experiment a small square, others a
  dot, all grey. Each turn has a small grey hint under its title ("book ·
  went deeper", "dead end", "experiment"; the link label only when it's 12
  characters or fewer). Then "+ N more steps · M questions still open"
  (N = steps not shown). No trail.json: the section is left out.

### SectionHeading
Serif h2 (34px desktop / 26px phone), a muted one-line subtitle under it, an
optional "See all" link on the right. Every home section uses it.

### NowStrip (the right-now strip)
No boxes, no icons. One band with a 1px `--border-subtle` line above and
below, equal columns split by 1px vertical rules (the first column has no
left rule or padding). Each column is one link: a 10.5px uppercase label
(Inter 600, letter-spacing .12em, `--text-muted`; only the build label uses
`--status-complete`), one serif line (DM Serif Display 19px, underlines on
hover) and a 13px muted line. Columns: "Build 01 · latest log", "Next
milestone" (countdown), "New exploration", "Still open" ("N questions nobody
has explored yet" / "From M explorations", linking to the newest open
thread). Phones: a sideways-scrolling row, columns about 70% wide with the
next one peeking in. Fewer than 3 columns: the strip hides.

### TopicPills
A row of hairline pills: **All** first (selected: 1.5px `--text-primary`
border), then one per topic from exploration frontmatter, then
"Has an experiment". On the home feed and /explore it sticks under the nav
(`top: var(--nav-height)`, and `--nav-height` must equal the real nav height). Selecting one filters the rows below on the
client and sets `?topic=`. Say "All", not "For you": there's no
personalisation yet.

The nav gets the same filter as a pill-shaped "All topics ▾" picker beside
search (desktop nav, phone top bar).

### BuildBanner (reference/build-banner.html, built 3 Dec)
Full width, not a card. Background `--bg-band`, fading from and back to
`--bg-primary` over 64px. No forced height: vertical padding 64px (desktop)
/ 40px (phone).
- Left: the build number as large outlined serif ("01"); kicker
  "Build · Robotics" in grey; while active a green live dot + "Updated N
  days ago" (from the newest log; other statuses show the hairline status
  pill); serif title; description; the countdown ("6 days", "To the next
  milestone", name); **Follow the build** (opens the build page at the top).
- Right: the big photo (16:9, radius 16) with a caption box on it (log
  number · date · "Latest", title, the log's first sentence), starting on
  the newest log. The whole photo links to that log (`/<slug>#log-NN`).
- Under it, a timeline line with the newest 4 logs that have photos, newest
  on the left (reference/polish-options.html, option A): each small 4:3
  photo hangs from its own dot on the line by a short 12px tick; date and
  title under it. 2, 3 or 4 photos spread evenly across the full width.
  The current log's dot, tick and outline turn white together. Done
  milestones in that date range sit on the line as a blue star with a small
  grey uppercase label above the line: halfway between the two logs' dots,
  or just right of a log's dot from the same day.
- Hover (pointer) or keyboard focus on a small photo switches the big photo
  and caption; leaving the timeline goes back to the newest. Touch: the
  first tap switches, a second tap (or tapping the big photo) opens the log.
  A click opens that log on the build page.
- Photo for a log without one: the previous log's photo, then the build
  thumbnail, then the motif art on its tone.
- Only the first big photo is preloaded; the other big photos mount when the
  timeline is first hovered, focused or tapped; small photos lazy-load.
- Under 900px: one column (kicker with "Build 01", title, description,
  photo, timeline, countdown, Follow the build); no big number. Under 640px
  the photo is 4:3, the timeline scrolls sideways with 104px photos and no
  titles, and the description is dropped.
- If the target date has passed and the milestone isn't done, say "N days
  late" rather than 0. Honest beats tidy.
- The countdown is computed in the browser (it depends on today's date);
  render nothing on the server to avoid a hydration mismatch, or pass the
  request date down.

### Timeline
Used for builds. Decided 1 Dec 2026 (replaces the rings and dashed future):
- Two marks only: a 20px filled star (`mark-star`, `--accent-strong`) for a
  milestone and a 10px filled circle (`--text-secondary`) for a log.
- One solid line (1.5px `--text-secondary`). No rings, no dashed future, no
  "planned" points.
- Only things that have happened appear (done milestones and published
  logs). What's next is shown only by the countdown text.
- Across: the latest 4–5 points, newest on the left, each with a date label
  and a serif title.
- Down: date column, rail, then title and the Expected / Happened / Broke
  notes. Newest at the top on the build page.

### Build page (reference/build-page.html, built 3 Dec)
- Hero: the build's `thumbnail` across the full page width, 600px tall
  (300px on phones), fading into `--bg-primary` at the bottom. No thumbnail:
  the newest log photo, then the motif art. The header overlaps the fade
  (230px; 70px on phones).
- Header: 01, grey kicker, live dot + "Updated N days ago" while active,
  h1, subtitle (the description); then like · "N comments" · save · share
  on the left and the countdown on the right. "N comments" scrolls to the
  discussion box (opens the side panel).
- The milestone strip (Timeline across, between two rules), the overview,
  then "Build log" with no extra gap (40px).
- The log: newest first on one rail (date column, a circle per log, a star
  per done milestone). Each log: title, text, photos, then one quiet grey
  line "EXPECTED … HAPPENED … BROKE …" with whichever are present.
- Photos (`photos:`): one sits beside the text (300px, 4:3); two side by
  side under it; three or more as a row of three with "+N" over the third.
  Phones: square, one photo takes half the width. Any photo opens a
  lightbox with all of that log's photos (arrows, Esc, swipe, focus kept
  inside and returned). `next/image` everywhere; the full-size image loads
  only when the lightbox opens.
- "Worth a look" (`refs:`): from 1200px a 300px right column (80px gap)
  aligned with the top of its log: small cards on `--bg-surface` with an
  icon by kind, title and source line with ↗ (explorations show their small
  thumbnail and "Exploration · N min"). Below 1200px, a row of pills under
  the log.
- The newest 5 logs; "Show N earlier logs" adds 5 more in place. Milestones
  always show. A link to a hidden `#log-NN` opens up to it.
- After the log: a box "N people are talking about this build" + **Open
  discussion · N**, which opens the side panel. "Questions
  this build raised" and the bottom comments section are gone. Parts and
  Files stay.

### QuickQuestions (authored, opens in place)
Questions Madhav writes himself, one small file each:
`src/content/questions/<slug>.md` with `id`, `question`, `hook` (2–3 lines
that make the reader want the answer without giving it), `links` (1–3 of
`{ type: exploration | build | step, slug, step? }`), `published`, `draft?`.
Every link must point at content that exists (validated). Questions outside
the site's content wait for the community feature (not in December).
- On a surface: up to 5 rows, each a serif question (21px desktop / 18px
  phone) with a small chevron. Hairline between rows.
- Clicking a row expands it in place (an accordion, never a new page). One
  open at a time. The open row (reference/polish-options.html, option A)
  gets a 3px accent bar on its left edge and a faint accent wash fading to
  the right; its chevron turns white; the other rows dim slightly. The hook
  shows as a quote in white Lora italic, then "Find out in" and the links
  as small cards in a 2-column grid (1 on phones): thumbnail, title and a
  grey line ("Exploration · 9 min", "Experiment in that trail", "Build 01").
- Each row has an anchor `#q-<slug>`; opening the page with that hash
  expands it, so a single question can be shared.
- `<button aria-expanded>` rows, keyboard accessible.

### ClipCard ("Clips")
Not a content type: it feeds on the others. Items come from every
`experiment` step in every trail, plus build logs that have a short `video`.
Media may be a YouTube Short URL (embedded on click) or a photo/clip.
A tall 9:16 thumbnail (radius 12, no border): poster image (YouTube
thumbnail for Shorts) or motif art on a tone, duration chip top-left for
video. Underneath: the serif title (16px, two lines at most) and a grey
meta line with where it's from ("Step 5 · <exploration>" or "Log 02 ·
<build>"). Links to the trail step or the build log.

### SourceCard ("Sources worth your time")
On a surface: type tag (hairline pill), serif title, "Used in N trails".
Only resources used in 2 or more trails. Links to `/resources/<id>`.

### Poll (visual only in the UI kit)
On `--bg-elevated`, radius 16. Header row: uppercase label + muted note.
Serif question. Before voting: a capsule split into up to 3 options (48px
tall). After voting: a 6px bar split by share (your choice in
`--accent-strong`, others in `--text-secondary` / `--border-medium`),
percentages in serif beneath, "You said: …" and **Change my answer**.
Wired up in a later step (guess first, then read; the build prediction).

### EdgeOfMap
Dashed top border. Left: kicker "The edge of the map", serif heading, one
paragraph. Right: open threads, each with the `step-open` icon, the serif
question, "Opened by: <exploration>", and an **I want this** button.

### Phone tab bar
Below 768px only: a floating capsule 22px above the bottom edge, on
`--bg-elevated` with a border and shadow. Home · Explore · Builds · Saved
(20px icons, 11.5px labels). The current tab sits on a darker inner pill.
The top nav keeps only the logo, search and the topic picker on phones.

## The homepage (decided 1 Dec): a fixed order, no randomness

1. Hero (unchanged; The Field).
2. "Quick questions" + "New this week" side by side. Fewer than 2 published
   questions: the whole block is skipped.
3. "Most popular" (subtitle "The explorations people read the most"): ONE
   row, as many cards as fit the grid: 4 from 1400px, 3 from 900px, 2 from
   560px, and 2 stacked on phones. Ranked by likes plus readers with
   progress; with no engagement data, the newest explorations. Hidden if
   there aren't enough explorations to fill it (4).
4. The newest build banner (`id="builds"`).
5. One row of exploration cards (no heading).
6. Clips: under the "Clips" heading, a carousel showing 5 at a time on
   desktop with arrow buttons, swipe on phones. 10 clips needed in
   production, 1 in dev and on previews; below that, skipped.
7. Two rows of exploration cards.
8. The next build banner, if there is one.
9. Then repeat: two rows, the next build banner, two rows, the next Clips
   carousel. Each carousel takes the next 10 unused clips, newest first, so
   no clip appears twice; a later carousel needs at least 5 unused clips,
   otherwise its slot is skipped (no thin carousel at the end of the feed). A slot whose builds or clips have run out is
   skipped; when both have, only card rows continue, loading on scroll
   until every published exploration has appeared. Builds left over when
   the rows run out still appear, at the end.

Rules: nothing appears twice on the page (the hero, New this week and Most
popular are excluded from the rows); a skipped block leaves no gap; blocks
are 40px apart (28px on phones). Feed rows are 3 cards on desktop;
leftovers join the last row.

### Footer
On every page: "© 2026 Beyond Why", then Privacy, Terms, YouTube, X,
Instagram as links (social URLs from one config, `src/lib/social.ts`), on
`--bg-primary` with a 1px `--border-subtle` line above, 13px muted text.
On a page shorter than the screen it sits at the bottom edge (the body is a
flex column and `<main>` grows); `npm run verify` checks this.

### 404 page (built in v2-launch)
A dead end on the trail, in the normal page frame (nav and footer): a
small grey dot and a 40px line leading into a dashed-border node (the
trail's dead-end look) with the dead-end icon and "404 · Dead end" as a
grey kicker, "This trail goes nowhere." (DM Serif, the page's one h1), a
Lora line in `--text-secondary`, and "Back to the homepage →" as an accent
link. Below, "Pick up another trail": the three newest published
explorations as ordinary cards. Served with a real 404 status (config
rewrites; unknown names with a dot, such as `/x.png`, too).

### Profile (built in v2-launch)
Two tabs, "Saved" (the default, `/profile/<name>`) and "Reading"
(`/profile/<name>/reading`), both private to the owner. Each lists
explorations and builds as the side panel's compact rows (thumbnail left,
title and grey meta right); Reading adds a 4px bar along the thumbnail's
bottom edge (`--text-primary` on a faint track, not the accent) and "N%
read" / "Finished" in the meta line. Old Deep Dive saves and progress show
as the Field. Empty states use the existing quiet EmptyState.

## Not now (designed, built later)

Built, then taken off the homepage (1 Dec); the components and loaders stay
in the codebase so they can come back: the right-now strip (NowStrip), the
sticky TopicPills bar (and `?topic=`), "Sources worth your time",
EdgeOfMap, and the rotating row headings. The curated robots row and
random placement were tried and dropped.


- The build prediction poll ("Will it hover by 20 December?").
- "Guess first, then read" on the exploration page (its own step, after the
  story view works).
- Personalised "For you".

## Approved 3 Dec (to build in later steps)

The build page and the build banner are built (v2-build; see their sections
above). The rest is recorded, not built yet. Where this differs from a section above, this
wins once the step that builds it lands.

### Build page
- The build thumbnail spans the full page width at the top and fades into
  the page at the bottom; the header overlaps the faded part.
- No extra gap above "Build log".
- Each log can have photos (frontmatter `photos:`). One photo sits beside
  the text (never full column width); two side by side; three or more as a
  row of three with "+N" on the last. Tap or click opens a lightbox.
- "Expected / happened" is optional per log, shown as one quiet grey line
  only when present.
- Per-log references (frontmatter `refs:` with the trail keys `youtube:`,
  `url:`, `isbn:`, `doi:`, plus exploration slugs) sit in a right margin
  column aligned with their log. Below 1200px they drop under the log as a
  row of small link pills. No kit or shop links.
- "Questions this build raised" is removed; its explorations become refs.
- The comments section at the bottom is removed; comments open in the side
  panel. "Open discussion · N" sits at the end of the log.
- The newest 5 logs show, then "Show earlier logs" adds 5 more in place.
  Milestones always show.

### Build banner (homepage)
- Optional build `color:` (reference/opening-colours.html, section 2):
  the band becomes a radial glow from the top right (120% 140% at 85%
  20%: glow, base at 45%, page at 100%), still fading to the page at top
  and bottom; muted text turns #a69f96 so every text keeps 4.5:1. The
  same colour tints the build page's hero fade and a wash at its top.
  All six are on /dev/kit.
- Left: 01, kicker, live dot + "Updated N days ago" while active, title,
  subtitle, countdown, Follow the build.
- Right: a big photo with a caption (log number, date, title, first
  sentence), starting on the newest log.
- Below: a timeline line with the newest 4 logs that have photos, as small
  photos each with a dot, plus milestones as a blue star on the line. The
  current log has a white outline.
- Hovering a small photo switches the big photo and caption to that log;
  leaving goes back to the newest. On phones a tap switches it and the
  timeline scrolls sideways. A click opens that log on the build page.
- Fallback photo: the previous log's photo, then the build thumbnail.

### Side panel (builds and explorations, identical)
- Closed: a small vertical tab fixed to the right edge, halfway down
  (Explore icon + label, comment icon + count). Builds show Discussion
  only; explorations show Explore | Discussion tabs.
- Opening: the tab morphs into the 400px panel (its box grows to full
  height and 400px wide, anchored right, ~250ms ease-out; tab content fades
  out, panel content fades in). The tab isn't shown while open. Closing
  reverses it. `prefers-reduced-motion`: a plain fade.
- The panel sits over the page (the page dims slightly, nothing reflows).
  Close with ✕, Esc or a click on the dimmed page; focus returns to the
  tab. The URL gets `#discussion` or `#explore`.
- The comment button in a build's header opens the same panel.
- Phones: no tab; a bottom sheet opened from the comment button (and a
  compass button in the navbar on explorations).
- Later (January): on screens wide enough that nothing has to move, the
  panel may take its own space instead.
- Built in v2-panel (`src/components/panel/SidePanel.tsx`): the tab is a
  40px button (aria-expanded, aria-controls) from 768px; the panel grows
  from the tab's box with a clip-path inset (250ms ease-out; tab content
  out over the first 100ms, panel content in over the last 120ms);
  reduced motion is a 150ms fade. The panel is a modal dialog (focus kept
  inside, page scroll locked with a stable scrollbar gutter so nothing
  moves). Phones: a sheet 85% of the screen with a grab handle; drag the
  handle down or ✕ to close. Comments mount the first time the panel opens
  (or the tab is hovered or focused). `openSidePanel(tab)` opens it from
  anywhere: the build header's comment button, "Open discussion · N", an
  exploration's comment button, the navbar compass (phones, explorations).
  The tab hides while the photo lightbox is open; otherwise it shows on
  every exploration and build page.
- Explore tab (sizes like YouTube's related list, polish step): "The build
  this feeds" (builds whose `explorations` lists this slug) as a
  full-width 16:9 photo card with an 18px title; then "Keep exploring": up
  to 5 rows, the 16:9 thumbnail about 55% of the row (45% on phones,
  radius 8), a 17px title up to 3 lines (line height 1.3), and 13px grey
  meta on two lines that never wrap ("Topic", then "N min · age"). 8px
  apart, no padding around a row, no underline, a faint row background on
  hover. Same topic first, then
  newest; never the current page; drafts only where drafts show. With
  fewer than 2 items in Explore the panel opens on Discussion.
- The panel is 480px from 1280px wide, 440px below (max 100vw - 48px). Comments in it: body 15px, names
  14px.
- Closing: the content fades out first, the box shrinks back into the
  tab's box on the same curve as opening (played in reverse), and only
  then does the tab reappear (its icons fade in over 100ms). The
  animations are cancelled only after the panel is hidden.

### Exploration page
- URL is `/<slug>`; `/explore/<slug>` redirects (308), and
  `/explore/<slug>?view=trail` and `/<slug>?view=trail` go to `/<slug>#trail`. Builds live at
  `/<slug>` too; `/builds/<slug>` redirects. Slugs can't clash with each
  other or with reserved names (top-level `src/app` segments, redirect
  sources, `public/` folders: `scripts/reserved-slugs.js`); validation
  enforces this.
- Step links are `/<slug>#trail-step-N`: until step 6 they scroll to the
  step's anchor in the story.
- Substack-style single centred column, fluid:
  `min(100% - 40px, clamp(640px, 58vw, 860px))` (640px to ~1100px wide,
  742px at 1280, 835px at 1440, 860px from ~1500; the full width less 20px
  each side below 768px). Everything in the article shares it: kicker, title, subtitle
  (the teaser), author line (avatar, name, date · N min read), a thin bar
  between two rules with like / comment / save / share on the left and a
  "Research trail" button (trail icon) on the right, then the story.
  Above the column (reference/opening-colours.html, option B): a
  full-width band, 220px on phones to 340px from 1280px, cropped from the
  centre (`heroFocus:` moves it): the `hero` image, else the thumbnail,
  else the motif art on its tone. It fades into the page over its lower
  ~60%, and the column overlaps it by 40px (phones) to 150px. No separate
  16:9 image under the action bar. Then the story (Lora, 1.75 line height: 18px on phones, 19px on laptops,
  20px from 1440px; about 75–90 characters a line). The button opens the research trail canvas (below).
- In the story, `<TrailStep n>` is an invisible anchor; `<DeadEnd>`,
  `<Experiment>` and `<Insight>` are quiet asides: a 1px left rule, a small
  grey uppercase label, no step numbers, no box. Episode h2s keep their
  ids; their section numbers are grey.
- End of the article: the "Open discussion · N" box (opens the panel on
  Discussion), then "Keep exploring": 3 normal exploration cards (same
  rules as the panel's list), 3 across, stacked on phones.
- The Full | Focus pill, the counts row ("3 sources · 1 dead end…"), the
  Story | Trail toggle, the left trail rail and the boxed motif banner are
  removed. The story never narrates the trail.
- Explore tab: "The build this feeds", then "Keep exploring" as compact
  cards (thumbnail left, title and grey meta right).

### Research trail (reference/trail-canvas.html; built in v2-trail)
- The "Research trail" button, `#trail` and `#trail-step-N` open a
  full-screen dialog over everything (navbar, edge tab and panel covered
  and inert). Top bar: ✕, "Research trail · <title>", "Back to the story".
  ✕, Esc or "Back to the story" return to the same scroll position; the
  hash is set and removed with replaceState. `#trail-step-N` opens with
  that step selected and centred. `/<slug>?view=trail` redirects (308) to
  `/<slug>#trail`; the old step-list page is gone.
- No page load: trail.json ships with the page. React Flow and dagre are
  one lazy chunk (next/dynamic), downloaded when the browser is idle after
  the story renders, or on hover/focus of the button; never in the page's
  initial JS (verify checks this).
- Layout: dagre, left to right, from the links only; fit to view with
  padding (phones instead start on the question at 0.8 zoom, since the
  whole trail fitted to 390px is unreadable).
- Nodes, 200px: a small kind line with its icon ("2 · Video · 3:10") and
  the serif title. Question: a stronger border. Dead end: dashed border,
  dimmer title. "What I think now": accent border, faint accent fill. Open
  thread: dashed accent edges to "Unexplored · your turn" ghost nodes, one
  per `ask:` (else one "Your turn"), each with "Start this trail →" (a
  Google search for the question, new tab, for now). A step with no
  outgoing link that isn't "now" or an open thread ends in a short grey
  dashed stub with no label.
- Edges: bezier, labelled with the link label in small grey text on the
  page colour.
- Controls bottom left (zoom in, zoom out, fit), a hint pill bottom centre
  that fades on the first interaction, no minimap. Tab moves between
  nodes in trail order; Enter selects.
- Selecting a node: an accent outline, its edges brighten and the rest dim.
  Desktop: a 330px details panel top right (kind and step, ✕, a YouTube
  thumbnail with a play icon for YouTube sources, the title, "What I
  took" / "Where it led", "Why it failed" for dead ends, "Tried" / "Saw"
  for experiments), then "Watch on YouTube" / "Open the book" (resource
  page) / "Read the paper" / "Open link" in a new tab, and "Read this part
  of the story" (closes the canvas and scrolls to `<TrailStep n>`; hidden
  without an anchor). Phones: the same in a bottom sheet, without the
  YouTube preview. Esc closes the details first, then the canvas.
