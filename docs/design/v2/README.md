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
   uppercase, letter-spacing .12em.

## Tokens: mock-up name → globals.css

| Mock-up | Use | Notes |
|---|---|---|
| `--bg` | `--bg-primary` | |
| `--surface` | `--bg-surface` | |
| `--raised` | `--bg-elevated` | hover card, polls, chips |
| `--ink` / `--ink2` / `--muted` | `--text-primary` / `--text-secondary` / `--text-muted` | |
| `--line` / `--line2` | `--border-subtle` / `--border-medium` | |
| `--accent` / `--accent-strong` | `--accent` / `--accent-strong` | don't change their values |
| small accent text (kickers, open counts, labels) | **new: `--accent-text`** | dark = `--accent`, light = `--accent-hover`; passes 4.5:1 on cream |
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
- Also in the set: `act-chevron` (dropdowns), `act-theme-light` (sun) and
  `act-theme-dark` (moon) for the theme toggle.
- Replace the old icons (`DeepDiveIcon`, `InsightCardIcon`, `BuilderLogIcon`)
  where they're used, once their pages are rebuilt.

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

### ExplorationCard (reference/card.html, decided 1 Dec)
- Resting: the 16:9 thumbnail with nothing on it (radius 12, 1px border;
  the image, else motif art on its tone), the serif title (two lines at
  most), and one meta line: TOPIC · N min read · relative date ("3 days
  ago"). No trail counts on cards (they stay in the exploration header).
- Grid: 3 per row from 900px, 2 from 560px, 1 on phones. Most Popular's
  four use a 4-up grid (4 across from 1200px, 2 × 2 below).
- Hovered (pointer devices only, after 350ms; also on keyboard focus): the
  card lifts into a taller card on `--bg-elevated`: the same thumbnail with
  a square save button on its top-right corner, the title, the meta line,
  the teaser (about 4 clear lines, then a fade), then the trail taste.
- The whole card, resting and hovered, is one link to the story. The save
  button is the only other control.
- Trail taste: a heading (the topic's `trailHeading` in topics.json, or the
  exploration's own `trailHeading`), then up to 3 turns on a thin line with
  plain dots: dead ends first, then experiments, then sources (never the
  question, an insight, "now" or an open thread), shown in trail order. A
  dead end is struck through with a hollow dot; an experiment gets an
  accent square dot. Then "+ N more steps · M questions still open"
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

### BuildBanner
Full width, not a card. Background `--bg-band`, fading from and back to
`--bg-primary` over 64px. No forced height: vertical padding 64px (desktop)
/ 40px (phone). Only the logs in its timeline (to `/builds/<slug>#log-NN`)
and the "Follow the build" button are links; milestones, the explorations
behind it and everything else are plain text.
- Left: the build number as large outlined serif ("01"), kicker
  "Build · Robotics" + hairline status pill, serif title, a two-line
  description, the countdown ("13 days" large serif, then "To the next
  milestone" / name / target date), **Follow the build** and
  ~~Kit · get notified~~ (removed 1 Dec: no kit until the marketplace).
- Right: the Timeline (across), the latest log as an Expected | Happened
  split, then "Explorations behind this build" as chips.
- Phone: one column; the timeline goes down, newest first; the description
  is dropped.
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

### ExpectedHappened
Two halves side by side (stacked on phones): "What I expected" on
`--bg-elevated`, "What happened" on `--accent-light` with an accent label.
Serif text. Comes from the latest log's frontmatter.

### QuickQuestions (authored, opens in place)
Questions Madhav writes himself, one small file each:
`src/content/questions/<slug>.md` with `id`, `question`, `hook` (2–3 lines
that make the reader want the answer without giving it), `links` (1–3 of
`{ type: exploration | build | step, slug, step? }`), `published`, `draft?`.
Every link must point at content that exists (validated). Questions outside
the site's content wait for the community feature (not in December).
- On a surface: up to 5 rows, each a serif question (21px desktop / 18px
  phone) with a small chevron. Hairline between rows.
- Clicking a row expands it in place (an accordion, never a new page): the
  hook in Lora, then "Find out in:" and the links as small cards (title +
  type icon; a step link opens `/explore/<slug>#step-<n>`). One open at a time.
- Each row has an anchor `#q-<slug>`; opening the page with that hash
  expands it, so a single question can be shared.
- `<button aria-expanded>` rows, keyboard accessible.

### ClipCard ("Clips")
Not a content type: it feeds on the others. Items come from every
`experiment` step in every trail, plus build logs that have a short `video`.
Media may be a YouTube Short URL (embedded on click) or a photo/clip.
Portrait 3:5, radius 16. Poster image (YouTube thumbnail for Shorts) or
motif art on a tone. Duration chip top-left for video. Bottom: dark fade,
the title (serif, light text in both themes) and where it's from
("Step 5 · <exploration>" or "Log 02 · <build>"). Links to
`/explore/<slug>#step-<n>` or the build log.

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

## The homepage (decided 1 Dec)

Top to bottom:
1. The hero (unchanged).
2. 24px below it, one block: the right-now strip, then (24px gap) "Most
   popular" (subtitle "The explorations people read the most") as ONE row
   of 3 cards, ranked by likes plus readers with progress. Without
   engagement data (database down, or fewer than 3 with any) it uses the
   curated fallback, else the newest explorations. It hides only when fewer
   than 3 explorations are available.
3. 40px below the block, one feed (items 40px apart, 28px on phones): rows
   of exploration cards (3 per row on desktop), no headings between rows,
   with special items slotted between them:
   - the newest build banner, right after the first row (`id="builds"`);
     older builds later;
   - "Quick questions" + "New this week" side by side;
   - the Clips carousel under its "Clips" heading (10 or more clips in
     production; 1 in dev and on previews so it can be reviewed);
   - "Robots, and the ideas behind them" (subtitle "From sensors to
     swarms"): one row of 3, hand-picked in `curation/homepage.mdx`
     (`robots:`), hidden if fewer than 3 are published.

Placement: after the first build banner, each other special item goes after
a random gap of 2 or 3 card rows; never two special items in a row, never
as the last item (a special that doesn't fit is left out). The randomness
is seeded by the date in Asia/Kolkata, so the order is stable for a day and
the same on server and client. Nothing repeats anywhere on the page: the
hero, the robots row, "New this week" and Most Popular each take their
explorations before the rows are made, and leftovers join the last row.
Rows appear as you scroll until everything has shown.

## Not now (designed, built later)

Built, then taken off the homepage (1 Dec); the components and loaders stay
in the codebase so they can come back: the sticky TopicPills bar (and
`?topic=`), "Sources worth your time", EdgeOfMap, and the rotating row
headings.


- The build prediction poll ("Will it hover by 20 December?").
- "Guess first, then read" on the exploration page (its own step, after the
  story view works).
- Personalised "For you".
