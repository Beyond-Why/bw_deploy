# Launch day: v2 → beyondwhy.org

A checklist for Madhav. Run it top to bottom; tick as you go. Nothing here
has been done yet. Never force-push; every change to `main` goes through
a pull request.

## 0. The day before

- [ ] The latest `v2` preview passes `npm run verify` and looks right on a
      phone and a laptop.
- [ ] Run `scripts/alias-counts.sql` in Supabase's SQL editor (production
      project, read-only). Note the numbers: after launch, the Field's
      like and comment counts should include them.
- [ ] Pick the domain that is primary (see 4). Today `beyondwhy.org`
      redirects to `www.beyondwhy.org`, but the site's canonical URLs,
      sitemap and share images use `https://beyondwhy.org`.

## 1. What to publish first

Production shows only content without `draft: true`. Today that is one
exploration, the Field. With 1 to 3 explorations the homepage is the hero
plus one row of cards; every other section hides itself until it has
enough items (Quick questions: 2, Most popular: 4, Clips: 10).

- [ ] `the-field-that-powers-the-world`: already published; it is the hero
      (`src/content/curation/homepage.mdx`).
- [ ] Your real explorations: set `draft: false` (or remove the line), check
      `published:` is today or earlier, and run `npm run trail -- <path>/log.md`
      if the log changed. Published content may not link to a draft
      (validation stops the build if it does).
- [ ] Build 01 (`src/content/builds/esp32-drone/`): publish only with your
      real logs. First delete the 7 sample logs, the Unsplash photos and
      `public/builds/esp32-drone/CREDITS.md`, and the "SAMPLE: Firmware
      flashed" milestone. Until then it stays a draft and the homepage has
      no build banner.
- [ ] Quick questions: publish at least 2 real ones, or the block stays
      hidden. The two `sample-*` questions stay drafts or get deleted.
- [ ] Leave every `sample-*` exploration as a draft (they never reach
      production), or delete them in a later PR.
- [ ] `npm run verify` passes on the commit you will merge.

## 2. Pull request v2 → main

- [ ] `git fetch origin && git checkout v2 && git pull --ff-only`
- [ ] `gh pr create --base main --head v2 --title "Beyond Why v2" --body "Explorations and Builds. Checklist: LAUNCH.md"`
- [ ] Wait for the Vercel preview on the PR and the checks. Open the
      preview and click through section 3 below on it first.
- [ ] Merge with **"Create a merge commit"** (not squash or rebase), so
      `v1-live` and the v2 history both stay intact.
- [ ] Vercel builds `main` and promotes it to production. Watch the build
      log on the Deployments page until it says Ready.
- [ ] Then deploy production once more with the build cache off:
      Deployments → the new production deployment → ⋯ → Redeploy, untick
      "Use existing Build Cache" (Vercel asks for your authenticator code).
      A cache left from the old site once mixed two font builds (8 Dec);
      after this rebuild, view source: the `__variable_…` classes on
      `<html>` must be the ones the CSS defines (`npm run verify`'s fonts
      check tests the same thing).

## 3. Right after, on beyondwhy.org

Use a private window (no old cache, signed out), then again signed in.

- [ ] `/` shows the Field hero, then the cards; the footer is at the bottom.
- [ ] `/the-field-that-powers-the-world`: the hero band, the story, the
      Research trail button (if it has a trail), the side panel tab.
- [ ] Old links redirect (308): `/deep-dives/the-field-that-powers-the-world`
      → the Field; `/deep-dives/the-field-that-powers-the-world/episode_3`
      → `/the-field-that-powers-the-world#episode-3`; `/explore` → `/`;
      `/builder-log/anything` → `/`; `/insight-cards/anything` → `/`.
- [ ] `/no-such-page` shows the "dead end" 404 page with status 404.
- [ ] `/robots.txt` and `/sitemap.xml` load; the sitemap lists only
      published pages, on the primary domain.
- [ ] View source on the Field: `<link rel="canonical">` and `og:image`
      use the primary domain. Paste the URL into a share preview (an X or
      WhatsApp draft, not sent) and check the image.
- [ ] Favicon in the tab; "Add to Home Screen" on an iPhone shows the logo.
- [ ] Sign in with email and with Google; sign out; sign in again.
- [ ] Like the Field, save it, post a comment, then undo all three. The
      Field's counts include the old Deep Dive likes and comments (the
      numbers from step 0).
- [ ] `/profile/<you>`: Saved and Reading tabs list the Field.
- [ ] A new sign-up gets the confirmation email (Resend), and its link
      lands back on the site signed in.
- [ ] Password reset email → `/reset-password` works.
- [ ] Vercel → the project → Logs: no new 500s in the first hour.
- [ ] Google Search Console: submit `https://<primary domain>/sitemap.xml`.

## 4. Domain and Vercel settings

- [ ] Primary domain. Either:
  - make `beyondwhy.org` primary (Vercel → Settings → Domains: set
    `www.beyondwhy.org` to redirect 308 to `beyondwhy.org`). The code
    already uses `https://beyondwhy.org`; **or**
  - keep `www` primary and change `NEXT_PUBLIC_SITE_URL` to
    `https://www.beyondwhy.org` in Production, then redeploy.
  (It is set today; the live canonical shows it points at the apex.)
- [ ] Production environment variables (names only; values in Vercel):
      `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
      `DATABASE_URL`, `NEXT_PUBLIC_ADMIN_USER_ID`, `SUPABASE_HOOK_SECRET`,
      `RESEND_API_KEY`, `NEXT_PUBLIC_SITE_URL`. All seven were set for
      Production and Preview on 5 Dec. `SUPABASE_SERVICE_ROLE_KEY` is set
      but no code reads it; remove it if nothing else needs it.
      `VERCEL_ENV` is set by Vercel. `VERCEL_AUTOMATION_BYPASS_SECRET` is
      only for local verification; it is not needed in Production.
- [ ] Turn off the Vercel toolbar on production: project bw_deploy →
      Settings → General → Vercel Toolbar → "Production Deployments": Off
      (today both are "Default (controlled at the team level)"), then
      Save. "Pre-Production Deployments" can stay on. Check in a private
      window that the toolbar no longer appears.

## 5. Supabase (production project)

Authentication → URL Configuration:

- [ ] Site URL: the primary domain, e.g. `https://beyondwhy.org`.
- [ ] Redirect URLs (the app sends people to `/auth/callback`,
      `/auth/confirm` and `/reset-password` on whichever host they used):
  - `https://beyondwhy.org/**`
  - `https://www.beyondwhy.org/**`
  - `https://*-beyond-why.vercel.app/**` (previews: they use the same
    Supabase variables as Production, so preview sign-ins, likes and
    comments are real production rows)
  - `http://localhost:3000/**` only if you sign in against production
    locally (better: don't).
- [ ] Auth Hooks → Send Email hook URL: `https://<primary domain>/api/auth/send-email`
      on the primary domain itself (a POST to the other one gets a 308
      redirect that the hook may not follow). Its secret matches
      `SUPABASE_HOOK_SECRET` in Vercel.
- [ ] Google provider: in Google Cloud → OAuth client, Authorized
      JavaScript origins include `https://beyondwhy.org` and
      `https://www.beyondwhy.org`; the redirect URI stays Supabase's own
      `https://<project-ref>.supabase.co/auth/v1/callback`.
- [ ] No migrations and no data changes on launch day. Old Deep Dive
      engagement is read through `src/lib/engagementAliases.ts`; nothing is
      rewritten.

## 6. Rolling back

If something is badly broken and can't be fixed in minutes:

- [ ] Vercel → Deployments → find the last production deployment from
      before the merge (commit `9045182`, tag `v1-live`) → ⋯ → **Promote to
      production**. The live site is back on v1 within a minute; no
      rebuild.
- [ ] Old URLs work again on v1. Likes, saves and comments made on v2
      stay in the database (keyed `exploration` / `build`) and reappear
      when v2 goes live again.
- [ ] Then fix forward: a branch from `main`, a PR, merge. To undo the
      merge in git instead, open a PR that reverts it
      (`git revert -m 1 <merge commit>` on a new branch). Never force-push
      `main` or move the `v1-live` tag.
- [ ] Supabase settings from section 5 can stay as they are; v1 uses the
      same callback paths.
