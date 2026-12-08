<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# vx — portfolio

The personal site of vx ([github.com/vx9k](https://github.com/vx9k)), live at [kthread.dev](https://kthread.dev): a portfolio, in English, designed as a monumental concrete facade printed in two inks. Its job is to say who vx is in a sentence, point to the work on GitHub, and give a way to get in touch.

## The brief

- **A facade you scroll down.** vx's choice (December 2026): the page is a full-bleed vertical elevation (`Frame.tsx`, `page.tsx`). The lintel, a limestone bar with the name and the status stamped into it; the monolith, a screen tall, with vx's skills set large across it (no second VX: the lintel's is the only mark, vx's choice); the colonnade, four void bays recessed between limestone piers, each a door: Work (to GitHub), Repositories, Skills, Contact (dialogs); and the plinth, a limestone bar with the email, GitHub, X and source links. The page scrolls; nothing scrolls sideways. The earlier one-screen rule is gone.
- **Monumental, raw, printed.** After poured-concrete monumental facades, Raster and Fondazione Prada, and the photocopied tape covers of kellersynth and industrial black metal: mass, hard light, and a print that looks copied. Bays are recessed: their lit right wall and floor are drawn as 45-degree hatching, their shadowed walls are solid void (light from the upper left). Display type runs through an SVG photocopy filter (`#xerox`), and toner grit (`#grit`, hard specks blended by difference) covers the page; both are inline SVG in `Frame.tsx`. Behind the monolith, the copier pass (`Copier.tsx`, WebGL): a light bar sweeps down every fourteen seconds and leaves streaks and grit, dithered into the two inks. No historical motifs (arches, columns, steles, Roman numerals), no serifs, no occult or genre imagery, no rounded corners anywhere, no soft shadows or soft gradients (the hatching is hard-stop), no drawn pictures, no generated images.
- **Two faces, after the tape covers.** vx's choice (December 2026). Pirata One, a narrow modern blackletter, sets the display: the skills filling the monolith, bay titles (running bottom to top), dialog titles and totals, in sentence case (blackletter capitals aren't drawn to run together), through `#xerox`. Its V reads as a U, so it never sets "VX" or any capital V. Grenze, a roman with blackletter cuts, sets everything else: "VX" at 900 (the lintel; the monolith has none), plates (capitals, `0.12em` tracking: the lintel, serials, figures, labels) and copy (sentence case), with lining figures. No third face, no monospace, nothing generic.
- **Two inks and a stamp.** Dark only, no theme switch. Void `#111110` and limestone `#DCD7CD`, nothing between: no greys, so secondary text is limestone too, set smaller. Red `#B82929` is a stamp, a small square beside the status and each bay's serial, never text (3.1:1 on void). Hover and focus flood a bay with limestone, void ink, in 50ms linear. Every colour is a token in `globals.css`. The mark is VX in limestone cut from a red square (`src/app/icon.svg`, rendered at 180px as `apple-icon.png` with `rsvg-convert`).
- **No project listings, no location, no group.** vx's choice: the page lists no projects, names no repositories, no place and not Poopware Laboratories, in visible copy, metadata, JSON-LD or the Markdown. Work is one bay that opens github.com/vx9k; the Repositories dialog shows only GitHub's totals and the languages by bytes.
- **No role, no statement.** vx's choice: the page doesn't call vx a software engineer (or anything else) and has no sentence about vx, in visible copy, metadata, JSON-LD or the share image; the title is just "vx". The monolith shows the skills instead (`showcase` in `content.ts`: the names from vx's list, not the sentences).
- **Plain copy.** No taglines, no clichés, no fake system serials ("SYS-01 // ..."), no genre wording. Each bay has one plain line and a plate of real figures.
- **Motion: the copier pass and the snap.** The copier pass is the one thing that moves, and only while the monolith is on screen and the tab is visible; a system that asks for reduced motion gets one still frame of it, and without JavaScript or WebGL the monolith is plain void. The bays and Close invert in 50ms linear, with no transitions under reduced motion. There's no Motion switch, and nothing is stored on the visitor's device.
- **Fast and accessible.** Static, small, usable without JavaScript (the dialogs open with invoker commands), WCAG 2.2 AA.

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
- **GitHub data, refreshed daily.** Like the projects list on vx's profile README (github.com/vx9k/vx9k), `scripts/github.mjs` reads the GitHub API (every public repo vx owns and every repo at Poopware Laboratories vx has commits in, with stars, vx's commits, language, last push and latest release; the languages by bytes; and the contribution calendar, through GraphQL) and writes `src/data/github.json`. `.github/workflows/github-data.yml` runs it every morning and commits the file to `main` when it changed, and that push makes Workers Builds redeploy. The site reads it at build time only (`src/app/github.ts`): no runtime API calls, no change to the CSP. It drives the bays' plates and the Repositories dialog. It still reads each repo's details (the page shows only totals), so the numbers stay checkable against the profile README. Its `EXCLUDE` list keeps out the profile repo and vx's configs (`dots`, `nvim`). It needs only the workflow's own `GITHUB_TOKEN`; if `main` is ever protected, the workflow needs a way to push.
- **Analytics.** Cloudflare Web Analytics, vx's choice: no cookies, nothing stored on the visitor's device. (The site itself stores nothing.) `layout.tsx` adds the beacon only when the build has the `CF_WEB_ANALYTICS_TOKEN` variable (set in the Workers Builds settings), and the CSP allows its script and the address it reports to. The Worker's logs and traces are on (`observability` in `wrangler.jsonc`); the zone's HTTP traffic analytics cover the rest. Nothing else that tracks, without the owner's say-so.
- The `compatibility_date` can't be newer than the `workerd` that `wrangler dev` ships, or local serving fails.

## Agent tooling

- **One agent, three skills.** Work in a single session; don't spawn subagents for this site. `.claude/skills/` holds `website` (the procedures: building, verifying with its Playwright `check.mjs`, updating dependencies, shipping), `design-system` (the inks, type, facade structure, print effects and interaction rules, and how to add anything) and `github-data` (the daily GitHub data and what the page shows from it). This file holds the rules and wins where a skill differs. vx also has the `frontend-design` plugin installed (user scope, claude-plugins-official): its general guidance yields to the brief here, as it says itself.
- **MCP servers** are in `.mcp.json`, enabled for the project in `.claude/settings.json`: Cloudflare's (`https://mcp.cloudflare.com/mcp`, which asks you to sign in to Cloudflare the first time) and `next-devtools-mcp`, which connects to a running `pnpm dev`.
- **Next.js** guidance comes from the bundled docs (the managed block at the top).
- No other skills or plugins are installed for the project. Review a skill before adding one, scripts included: skills run with the agent's full permissions.

## Layout of the code

```
src/worker.ts         runs for "/" only: Markdown for Accept: text/markdown, else the HTML
src/app/
  layout.tsx          <html>, fonts, metadata, viewport, the Trusted Types policy, the skip link, the analytics beacon
  page.tsx            the monolith (with the copier pass), the colonnade of bays, the dialogs, and its JSON-LD
  not-found.tsx       exported as 404.html, in the same frame
  content.ts          everything the page says: the name and status, the bays' lines, skills and the showcase, contact, links
  github.ts           the GitHub data's types and helpers (dates as "16 Nov 2026", plurals)
  globals.css         the inks, utilities, the facade, the bays, the dialogs, reduced motion, forced colours
  index.md/route.ts   the page as Markdown, for agents
  robots.txt/route.ts robots.txt, with the Content Signal
  opengraph-image.tsx, sitemap.ts, manifest.ts, icon.svg, apple-icon.png
src/data/github.json  what scripts/github.mjs last read from GitHub; written by the daily workflow, not by hand
src/components/site/  Frame (the lintel, the plinth, and the print: grit and the photocopy filter),
                      Sheet (the dialog frame and the invoker-command helpers),
                      Copier (the copier pass behind the monolith: WebGL, the one client component)
src/assets/fonts/     Grenze Black (subset to ASCII) and Pirata One (unmodified: its licence reserves the name), for the share image, with the OFL licence
public/_headers, public/_redirects
scripts/csp.mjs       after next build: hashes the inline scripts into the CSP
scripts/github.mjs    refreshes src/data/github.json from the GitHub API (run daily by .github/workflows/github-data.yml)
```

The page is server components rendering static markup, with one client component: `Copier.tsx`, which needs WebGL. Keep it that way: add `"use client"` only where a browser API or event handler needs it. The only inline script of the site's own is the Trusted Types policy in `layout.tsx`, hashed into the CSP like Next's.

## Content rules

- **Only true claims.** Everything on the page must be checkable against vx's GitHub profile and public repos, or come from vx directly. Don't invent projects, products, stats, users, clients, dates or testimonials.
- **No projects, no location, no group.** The page doesn't list projects, name repositories, say where vx lives or name Poopware Laboratories: vx's choice. The work slab and the Repositories dialog show GitHub's totals only, from `github.json`, and link to GitHub.
- **Skills** are vx's own list. Don't add skills vx hasn't named, even ones the languages show.
- All copy and data live in `src/app/content.ts`, never inline in a component (structural labels such as "Commits", "Close" and "Skip to content" are the exception).
- No role or job title anywhere, and no statement about vx (see the brief).
- Write plainly: sentence case in the source (display type and plates are set in capitals by CSS), active voice, no exclamation marks, no em dashes, none of the marketing words ("elevate", "seamless", "unleash", "next-gen" and so on). State what a thing is and what it does; no taglines or claims about impact.

## Accessibility

Target WCAG 2.2 AA, checked at phone and desktop widths:

- Semantic landmarks, one `h1` ("vx", visually hidden in the monolith on the home page; "404" on the 404), a heading outline without gaps (`h1`, then an `h2` titling each dialog), the colonnade as a `nav` labelled "Index", `aria-labelledby` on each dialog, the skip link, visible focus on everything (a sharp outline that takes no space, inset in void on a flooded bay), and `aria-hidden` on purely decorative marks: the stamps and the print SVG.
- Dialogs are modal: opening one moves focus to its Close button, focus stays inside until it closes, and closing returns it to the bay that opened it. Every button that opens one has `aria-haspopup="dialog"`.
- Text at 4.5:1: limestone and void are 13.2:1 both ways, and nothing else is text. The grit is sparse enough to leave it readable; keep it so. Check at 1440×900, 1366×768, 1920×1080, 768×1024, 390×844 and 375×667: no sideways scroll at any of them.
- Targets at least 24px. Images get real `alt` text describing what they show; decorative ones get `alt=""`.
- `prefers-reduced-motion` removes every transition. Forced colours (Windows contrast themes) drop the print, the copier pass and the photocopy filter, draw bays with a system border and the system highlight, and let the stamps and language bars keep their colours (`forced-color-adjust: none`).

## Performance

The site is static and small; keep it that way. Runtime dependencies are Next and React, nothing else. Fonts are self-hosted by `next/font`; the share image, which `next/og` draws without it, reads Grenze Black (subset to ASCII) and Pirata One (whole, since a subset would be a modified version of a font with a reserved name) from `src/assets/fonts/` (with its OFL licence). The grit and the photocopy filter are inline SVG filters, a few hundred bytes; there are no images on the page, and `next/image` optimisation isn't available in a static export anyway. No analytics beyond Cloudflare Web Analytics, and no trackers or third-party embeds, without the owner's say-so (see the CSP below). Prefer CSS to JavaScript for motion; no animation libraries.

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
