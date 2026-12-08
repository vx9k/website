<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# vx — portfolio

The personal site of vx ([github.com/vx9k](https://github.com/vx9k)), live at [kthread.dev](https://kthread.dev): a portfolio, in English, on one screen, designed as an industrial brutalist interface. Its job is to say who vx is in a sentence, point to the work on GitHub, and give a way to get in touch.

## The brief

- **One screen, no scrolling.** vx's choice: the whole site is the first screen, at every size from a small phone up (`Frame.tsx`). From 64rem, a rail on the left (the wordmark, the status, the dialogs' buttons at its head; the Motion switch and the email, GitHub and X links at its foot) bounded by one vertical seam, and beside it the slabs, stacked: the beam (the `h1`: the name and the role), the line on what vx does, the work slab, and the telemetry. Below 64rem the rail's head is a bar across the top, its foot a bar across the bottom, and the slabs stack between. The beam takes whatever height the rest leaves. Everything else opens in a dialog: Repositories, Skills, Contact. Only a dialog scrolls, inside itself. Keep anything new inside that budget and check the shortest screens (375 by 667); if the page itself has to scroll, something has to give. Zoomed text may still scroll, as WCAG's reflow rule needs: don't lock the page's overflow.
- **Industrial brutalist, monumental.** vx's choice (December 2026), after Raster and Fondazione Prada: mass, scale and a hard grid, translated into a systems-engineering interface. Flat matte surfaces, 1px seams, square cells, and nothing else. No historical motifs (arches, columns, steles, Roman numerals), no serif faces, no textures (stone, paper, grain), no rounded corners anywhere (`border-radius: 0`), no shadows, no gradients, no drawn pictures, no generated images. The old Soviet-poster design (the paint, the needle, the lamp bar, the year) is gone: don't bring any of it back.
- **Two faces, each with one job.** Inter, variable: the beam, the titles and the slab names at 900 in capitals, `letter-spacing: -0.045em`, `line-height: 0.88`; every sentence at 400 to 500. JetBrains Mono, vx's choice: metadata only (indices `01`, tags, counts, the rail's rows, labels), in capitals, tracked `0.08em`, with tabular figures. No third face. If an element can be removed without losing meaning, remove it.
- **Palette.** Dark only, vx's choice: no light theme and no theme switch. Obsidian canvas `#080808`, concrete slabs `#121212` and `#1A1A1A`, bone ink `#ECECEC`, ash `#8A8A8A` for metadata (the brief's `#7A7A7A` fails 4.5:1 on the slabs), seams `1px solid #262626`, and vermilion `#D92B2B` for the status mark alone, never for text (it's 4.1:1 on obsidian). Hover and focus invert: bone ground, obsidian text. The telemetry steps from seam to bone in four greys. Every colour is a token in `globals.css`. The mark is "VX" in bone cut from a flat vermilion square (`src/app/icon.svg`, rendered at 180px as `apple-icon.png` with `rsvg-convert`).
- **No project listings.** vx's choice: the page lists no projects and names no repositories. The work is one slab that links to github.com/vx9k, with GitHub's totals (commits, public repositories, the top languages as tags); the Repositories dialog shows only totals and the languages by bytes, with a link to all repositories on GitHub. The page names no location and no group either (both vx's choice), in visible copy, metadata, JSON-LD or the Markdown.
- **Motion: mechanical, in CSS, with a switch.** Very little moves, and nothing eases: rows, the work slab and Close invert in 60ms linear; the dialogs slide and fade in 120ms linear; a few telemetry cells blink. No load animations, nothing bouncy. Animate only `transform`, `translate`, `opacity` and (for the 60ms inversions) colours; no JavaScript animation. The Motion switch at the foot of the rail stops all of it and remembers the choice; it starts off for anyone whose system asks for reduced motion (`Motion.tsx`). Anything new that moves must stop with it.
- **Fast and accessible.** Static, small, usable without JavaScript (the dialogs open with invoker commands, and the switch is a checkbox), WCAG 2.2 AA.

## Commands

```sh
pnpm install     # pnpm only; the lockfile is committed
pnpm dev         # local dev server (also rewrites the managed block above; leave it)
pnpm build       # static export to out/, then the CSP's script hashes: the check that must pass
pnpm wrangler dev  # serve out/ through the Workers runtime, as in production
pnpm lint        # currently broken: typescript-eslint doesn't support TypeScript 7 yet
```

There are no tests. Verify a change by building, serving `out/` (`pnpm wrangler dev`; restart it after a rebuild) and looking at it in a browser at desktop and phone widths.

## Stack

- **Dialogs without scripts.** Each dialog is a `<dialog>` opened as a modal by a button with `command="show-modal"` and `commandfor` (invoker commands: Chrome 135, Firefox 144, Safari 26.2), closed by Esc, its Close button, or a click outside where `closedby="any"` is supported. React's types don't know these attributes yet, so `Sheet.tsx` spreads them in.
- **Next.js 16, App Router, `output: "export"`.** Fully static, so there are no Next.js server features: no request-time route handlers, no server actions, no `next/image` optimisation, no middleware, no `redirects`/`headers` in `next.config`. What a static export does support, the site uses: server components rendered at build time, the Metadata API (title, description, Open Graph, canonical), `opengraph-image.tsx` (the share image, drawn with `next/og` at build time), `sitemap.ts`, `manifest.ts`, static `GET` route handlers (`robots.txt`, `index.md`), file-based icons, `not-found.tsx` (exported as `404.html`), `next/font`, inlined CSS and the React Compiler. Read the version-matched docs in `node_modules/next/dist/docs/` before relying on any API.
- **React 19 with the React Compiler.** Don't hand-write `useMemo`/`useCallback` for performance.
- **Tailwind CSS v4.** Configured in CSS (`@theme` and `@utility` in `src/app/globals.css`); there's no `tailwind.config.*`. `source("..")` on the import limits class scanning to `src/`.
- **TypeScript 7**, strict. `@/*` maps to `src/*`.
- **Cloudflare Workers static assets** (`wrangler.jsonc`). Every request but one is answered from `out/` without running code, so it's free and unmetered on the free plan. The exception is `/`, which runs `src/worker.ts` first (`assets.run_worker_first`): it reads `Accept`, and a request that prefers `text/markdown` gets `out/index.md` (with `Content-Type: text/markdown`, `Vary: Accept` and an estimated `x-markdown-tokens`); everything else, browsers included, gets the HTML. `_headers` still applies to what the Worker serves through the `ASSETS` binding. Keep the Worker that small, and keep `run_worker_first` to `/`, so the rest stays free. `public/_headers` sets response headers and `public/_redirects` the redirects (the old `/en`, `/es` and `/pt` go to `/`); both are copied into `out/`. Unknown paths get `404.html` with a 404 status.
- **Deploys.** Cloudflare Workers Builds is connected to this repo: every push to `main` runs `pnpm run build` then `pnpm wrangler deploy`, and every other branch gets a preview URL posted on its PR. Work on a branch, open a PR, and check the preview.
- The Worker is named `website`; the `name` in `wrangler.jsonc` must match it. `kthread.dev` is a Custom Domain in `wrangler.jsonc`; `www.kthread.dev` redirects to it through a Redirect Rule on the zone. The zone's DNS also carries iCloud mail records: leave them alone. Build commands live in the Cloudflare dashboard and use `pnpm wrangler …`, never `pnpm dlx`/`npx` without a local install.
- **Agents.** `src/app/index.md/route.ts` writes the page as Markdown from `content.ts` and `github.json` at build time, so the two can't drift; it's also served at `/index.md`. `robots.txt` (a route, since Next's robots type has no field for it) and `_headers` both send a [Content Signal](https://contentsignals.org/): `search=yes, ai-input=yes, ai-train=no`, vx's choice. Change it in both places together.
- **GitHub data, refreshed daily.** Like the projects list on vx's profile README (github.com/vx9k/vx9k), `scripts/github.mjs` reads the GitHub API (every public repo vx owns and every repo at Poopware Laboratories vx has commits in, with stars, vx's commits, language, last push and latest release; the languages by bytes; and the contribution calendar, through GraphQL) and writes `src/data/github.json`. `.github/workflows/github-data.yml` runs it every morning and commits the file to `main` when it changed, and that push makes Workers Builds redeploy. The site reads it at build time only (`src/app/github.ts`): no runtime API calls, no change to the CSP. It drives the telemetry, the work slab's totals and tags, and the Repositories dialog. It still reads each repo's details (the page shows only totals), so the numbers stay checkable against the profile README. Its `EXCLUDE` list keeps out the profile repo and vx's configs (`dots`, `nvim`). It needs only the workflow's own `GITHUB_TOKEN`; if `main` is ever protected, the workflow needs a way to push.
- **Analytics.** Cloudflare Web Analytics, vx's choice: no cookies, nothing stored on the visitor's device. (The one thing the site itself stores is the Motion switch's setting, `motion` in localStorage: a preference the visitor sets, never sent anywhere.) `layout.tsx` adds the beacon only when the build has the `CF_WEB_ANALYTICS_TOKEN` variable (set in the Workers Builds settings), and the CSP allows its script and the address it reports to. The Worker's logs and traces are on (`observability` in `wrangler.jsonc`); the zone's HTTP traffic analytics cover the rest. Nothing else that tracks, without the owner's say-so.
- The `compatibility_date` can't be newer than the `workerd` that `wrangler dev` ships, or local serving fails.

## Agent tooling

- **One agent, two skills.** Work in a single session; don't spawn subagents for this site. `.claude/skills/website/SKILL.md` holds the procedures (verifying a change, updating dependencies, shipping). `.claude/skills/unslop/` is [heydamir/unslop](https://github.com/heydamir/unslop) (commit `a6f121e`, CC BY 4.0, by Damir Sokolovsky; keep its credit and `LICENSE`, and leave its files as they are), for design passes: auditing the page for AI-looking patterns and fixing them pass by pass. Its Codex-only `agents/openai.yaml` is left out. This file holds the rules and wins where either skill differs: the brief, the content rules and the CSP stand, so no generated images, no new colour beyond the palette, and no copy that fails the content rules below.
- **MCP servers** are in `.mcp.json`, enabled for the project in `.claude/settings.json`: Cloudflare's (`https://mcp.cloudflare.com/mcp`, which asks you to sign in to Cloudflare the first time) and `next-devtools-mcp`, which connects to a running `pnpm dev`.
- **Next.js** guidance comes from the bundled docs (the managed block at the top).
- No other skills or plugins are installed for the project. Review a skill before adding one, scripts included: skills run with the agent's full permissions. (unslop's two scripts were reviewed when it was added: `snapshot.mjs` saves a live page with Playwright, and `story.mjs` renders a video through a server bound to 127.0.0.1 and ffmpeg.)

## Layout of the code

```
src/worker.ts         runs for "/" only: Markdown for Accept: text/markdown, else the HTML
src/app/
  layout.tsx          <html>, fonts, metadata, viewport, the Trusted Types policy, the skip link, the analytics beacon
  page.tsx            the screen's slabs (the beam, the line, the work, the telemetry), the dialogs, and its JSON-LD
  not-found.tsx       exported as 404.html, in the same frame
  content.ts          everything the page says: the hero, the work slab, skills, contact, links, section titles
  github.ts           the GitHub data's types and helpers (dates as "16 Nov 2026", plurals)
  globals.css         tokens, utilities, the frame, the slabs, the dialogs, the motion
  index.md/route.ts   the page as Markdown, for agents
  robots.txt/route.ts robots.txt, with the Content Signal
  opengraph-image.tsx, sitemap.ts, manifest.ts, icon.svg, apple-icon.png
src/data/github.json  what scripts/github.mjs last read from GitHub; written by the daily workflow, not by hand
src/components/site/  Frame (the screen: the rail's head and foot, the slabs between), Telemetry (the contribution calendar),
                      Sheet (the dialog frame and the invoker-command helpers), Motion (the switch and its small inline script)
src/assets/fonts/     Inter Black, subset to ASCII, for the share image, with its OFL licence
public/_headers, public/_redirects
scripts/csp.mjs       after next build: hashes the inline scripts into the CSP
scripts/github.mjs    refreshes src/data/github.json from the GitHub API (run daily by .github/workflows/github-data.yml)
```

The page is server components rendering static markup, with no client components. Keep it that way: add `"use client"` only where a browser API or event handler needs it. The one script of the site's own is the Motion switch's, a few lines inline right after it (`Motion.tsx`), hashed into the CSP like Next's.

## Content rules

- **Only true claims.** Everything on the page must be checkable against vx's GitHub profile and public repos, or come from vx directly. Don't invent projects, products, stats, users, clients, dates or testimonials.
- **No projects, no location, no group.** The page doesn't list projects, name repositories, say where vx lives or name Poopware Laboratories: vx's choice. The work slab and the Repositories dialog show GitHub's totals only, from `github.json`, and link to GitHub.
- **Skills** are vx's own list. Don't add skills vx hasn't named, even ones the languages show.
- All copy and data live in `src/app/content.ts`, never inline in a component (structural labels such as "Commits" and "Skip to content" are the exception).
- Say "software engineer" once at most in visible copy (the beam's role).
- Write plainly: sentence case in the source (the beam, titles and metadata are set in capitals by CSS), active voice, no exclamation marks, no em dashes, none of the marketing words ("elevate", "seamless", "unleash", "next-gen" and so on). State what a thing is and what it does; no taglines or claims about impact.

## Accessibility

Target WCAG 2.2 AA, checked at phone and desktop widths:

- Semantic landmarks, one `h1` (the beam), a heading outline without gaps (`h1`, an `h2` for the work, and an `h2` titling each dialog), `aria-labelledby` on the work and on each dialog, the skip link, visible focus on everything (a sharp 2px outline that takes no space, inset on inverted rows), and `aria-hidden` on purely decorative marks: the indices, the status mark and the telemetry's cells (their caption says what they show).
- Dialogs are modal: opening one moves focus to its Close button, focus stays inside until it closes, and closing returns it to the button that opened it. Every button that opens one has `aria-haspopup="dialog"`.
- Text at 4.5:1 (3:1 for large text). Everything sits on solid surfaces, so it's the tokens' ratios, noted in `globals.css`; ash is the lowest, 5.0:1 on the lighter slab. Vermilion is never text. Check at 1440×900, 1366×768, 1920×1080, 768×1024, 390×844 and 375×667.
- Targets at least 24px. Images get real `alt` text describing what they show; decorative ones get `alt=""`.
- The Motion switch turns off all motion, and `prefers-reduced-motion` turns it off by default (with scripts, the switch starts off; without them, the system setting stops it). Forced colours (Windows contrast themes) must leave everything readable and every control visible: seams become `CanvasText`, inversions use `Highlight`, the status mark, the cells and the language bars keep their own colours (`forced-color-adjust: none`), and the switch is drawn with borders so it survives.

## Performance

The site is static and small; keep it that way. Runtime dependencies are Next and React, nothing else. Fonts are self-hosted by `next/font`; the share image, which `next/og` draws without it, reads Inter's static 900 instance, subset to ASCII, from `src/assets/fonts/` (with its OFL licence). There are no images on the page; `next/image` optimisation isn't available in a static export anyway. No analytics beyond Cloudflare Web Analytics, and no trackers or third-party embeds, without the owner's say-so (see the CSP below). Prefer CSS to JavaScript for motion; no animation libraries.

## Security headers

Every static response, the 404 included, carries:

- **Content-Security-Policy.** `default-src 'none'`, then only what the page uses, all from `'self'`: scripts, styles, images, fonts, the manifest and `connect-src`. The one other origin is Cloudflare Web Analytics: its beacon in `script-src` (`static.cloudflareinsights.com`, which sends CORP, so cross-origin isolation lets it load) and the address it reports to in `connect-src` (`cloudflareinsights.com`). `base-uri`, `form-action` and `frame-ancestors` are `'none'`, requests are upgraded to HTTPS, and Trusted Types are required, with one policy allowed: `default`.
  - Scripts: `'self'`, the analytics beacon and a hash of each inline script. Next.js writes its bootstrap and each page's data inline, so `scripts/csp.mjs` joins each run of adjacent inline scripts into one (their number depends on how the build machine's streams flush) and hashes every inline `<script>` in `out/` after `next build` and puts the hashes in place of `INLINE_SCRIPT_HASHES` in `out/_headers`. The hashes change with every build, so never write them by hand, and never add `'unsafe-inline'` to `script-src`. The script fails the build if the token is missing or a line passes Cloudflare's 2,000-character limit.
  - Styles: `'self' 'unsafe-inline'`, because the stylesheet is inlined (`experimental.inlineCss`) and Next.js writes the fonts' variables into a `<style>` tag.
  - Trusted Types: Next.js loads its lazy chunks by setting `script.src` to a string, which Trusted Types blocks, so the first thing in each page's `<head>` is an inline script (`trustedTypesPolicy` in `layout.tsx`) that creates the `default` policy. It lets through script URLs under this origin's `/_next/static/` and throws for anything else, and it has no HTML or script conversions, so every other sink stays blocked. It returns the URL exactly as given: Turbopack recognises a loaded chunk by its `src` attribute, and a rewritten URL leaves the `import()` waiting forever with no error. Nothing on the page writes HTML or script into the DOM (`dangerouslySetInnerHTML` is only rendered on the server); don't add code that sets `innerHTML`, `script.text` or similar in the browser.
- **Strict-Transport-Security** for two years, subdomains included (the zone's other records are iCloud mail). It isn't marked `preload`: that list is hard to leave, so it's the owner's call.
- **X-Content-Type-Options** `nosniff`, **X-Frame-Options** `DENY`, **Referrer-Policy** `strict-origin-when-cross-origin`, and a **Permissions-Policy** that turns off every powerful feature.
- **Cross-Origin-Opener-Policy** `same-origin` and **Cross-Origin-Embedder-Policy** `require-corp`, so the page is cross-origin isolated, and **Cross-Origin-Resource-Policy** `same-origin`. Also **Origin-Agent-Cluster** and **X-Permitted-Cross-Domain-Policies** `none`, and the **Content-Signal** above.

Anything from another origin (analytics, a font service, an embed, an image) needs that origin in the matching directive, and under `require-corp` it has to send CORP or CORS headers. After any change, open `/` and a 404 with the browser console open and check for CSP errors.

## Code style

- Match the surrounding code: small components, Tailwind classes inline, and comments that explain *why* in plain sentences.
- Server components by default. Add `"use client"` only for event handlers or browser APIs.
- `gap-*` not `space-*`, `size-*` for squares, and the semantic tokens (`text-muted`, `bg-surface`, `bg-accent`, `border` for hairlines) rather than raw palette classes.
- Semantic HTML over `div`s. Remove unused code, styles and strings when deleting a feature.
- Commit messages: a short imperative summary line, then a body that explains the change.
