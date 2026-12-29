# kthread.dev

The personal site of vx ([github.com/vx9k](https://github.com/vx9k)), served at [kthread.dev](https://kthread.dev). It shows employers, clients and developers what vx builds, how much of it is vx's, and how to get in touch: six projects with rendered pictures, GitHub figures that follow every push, an activity page, search and questions, a contact form, a guestbook, in English and Spanish. The look is [Harpia](https://github.com/apexsur/harpia), apex.sur's design language. It runs on Cloudflare Workers through OpenNext, on free plans only.

The approved design is `docs/superpowers/specs/2026-12-29-harpia-overhaul-design.md`. The first version's design and plan (`2026-12-15-kthread-dev*`) still explain the hosting, moderation and agent-facing parts; their look and scope are replaced. Read the current design before starting work. Where this file and the design differ, this file wins; update both together.

What the site runs on, IDs, departures from the designs and what's left to set up are in `docs/infra.md`.

## Rules

- **Free plans only.** Nothing that needs Workers Paid or a paid zone plan. When a free allowance runs out, the feature pauses (the counter stops counting, notes are held, questions wait until tomorrow); nothing bills and no page breaks. Free limits that shape the code: 100,000 Worker requests a day and 10 ms CPU per request; KV 1,000 writes a day (KV holds the GitHub data and OpenNext's page cache, which writes only when a page renders again); D1 5M rows read and 100k written a day; Workers AI 10,000 neurons a day; 5,000 image transformations a month.
- **Never touch vx's mail.** `kthread.dev`'s MX, SPF, DKIM and DMARC records belong to iCloud. Email Routing lives on `mail.kthread.dev` only. Check `dig MX kthread.dev` before and after any DNS or email change.
- **vx's email address never goes in the repository**, which is public: not in code, config, tests, docs or commit messages, and not on the site. It lives in the Worker secret `ADMIN_EMAIL`. Tests use `admin@example.com`.
- **Only vx's own public work.** Projects with a page: Hemalith (lead), Arara, Tero, surOS, Hornero, wt-nix. The apex.sur ones always show vx's share of the commits. "Also public": `nix`, `dots`, `nvim`, and the other repos in the `apexsur` organization that vx has commits in, found by the refresh; repos without vx's commits, forks and `.github` stay off. No client sites, no other people's work.
- **Only true claims.** Project text comes from each repository's README, figures from the GitHub API, and the rest from vx. Say when a project is early or, like surOS, not written yet. Don't invent copy about vx.
- **Privacy.** No cookies of the site's own on public pages and no stored IP addresses. The one thing kept on a visitor's device is the theme, in `localStorage` under `theme`, and only after they choose one. Presence is a number, questions and contact messages aren't stored. Cloudflare Web Analytics is the only analytics.
- **English and Spanish.** Every page, twin and share image exists in both. vx approves new Spanish text before it goes live. `/admin` is in English only, and guestbook notes stay in the language they were written in.
- **Latest versions of everything**, looked up (`npm view <pkg> version`, GitHub releases), never assumed. Pin GitHub Actions to the latest release's commit SHA. When the latest releases conflict, pick the combination that keeps the most at latest and write down why.
- **Ask before** deploying to production, merging to `main`, changing DNS, or deleting any Cloudflare or GitHub resource.

## Stack

- **Next.js 16 (App Router) on Cloudflare Workers via `@opennextjs/cloudflare`.** This Next version has breaking changes from older training data: read `node_modules/next/dist/docs/` and OpenNext's Cloudflare docs before writing code. `next dev` may append a managed block to this file; leave it.
- **Two root layouts**, `src/app/(en)/` and `src/app/es/`, so that `<html lang>` is right; the pages themselves are in `src/views/` and take a `locale`. `src/app/global-not-found.tsx` is the 404 for both.
- **A custom Worker entry, `src/worker.ts`,** wraps OpenNext's handler: the `/admin` Access check, security headers and a per-response CSP nonce (added with `HTMLRewriter`, after the cache), Markdown negotiation, `/mcp` (`src/mcp.ts`), the live socket, GitHub's webhook, search and questions (`src/server/api.ts`), and the daily cron (`0 6 * * *`), which refreshes the figures in case a webhook delivery was missed.
- **The `Live` Durable Object** (`src/server/live.ts`) holds one hibernating WebSocket per open page. It counts who is here, counts guestbook reactions and shows pushes at once; its alarm refreshes the stored figures at most once an hour, because each refresh renders pages again and KV allows 1,000 writes a day.
- **Build-time values:** `next build` reads `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `NEXT_PUBLIC_CF_ANALYTICS_TOKEN`; the defaults are the production values, and an empty analytics token means no beacon. `pnpm build` first generates `src/generated/` (Harpia's stylesheet, the projects and the search passages from `content/projects/`) and renders the share images into `public/og` (ignored by git).
- **Caching:** OpenNext's KV incremental cache (R2 needs a payment method on file, so it isn't used), D1 tag cache and Durable Object queue. Pages render once and are revalidated by tag (`github`, `guestbook`). A build can't read KV or D1, so its pages have no figures or notes; the Worker revalidates them once per deployed version (`src/lib/after-deploy.ts`). Only the counter, the forms, `/admin` and the APIs run per request.
- **Search:** passages are matched by words in the Worker (`src/lib/search/words.ts`) and by meaning in Vectorize with `bge-m3` (`meaning.ts`), and the two rankings are merged. Without Vectorize, as in previews and local runs, words alone still work. Answers come from `gemma-4-26b` over the best six passages, at most 200 a day, so that the guestbook's moderation keeps at least 3,000 neurons.
- **Bindings:** KV `GITHUB` (GitHub data, key `github:v2`), D1 `DB` (views, notes, alerts, daily limits, OpenNext tags), KV `NEXT_INC_CACHE_KV` (OpenNext cache), Durable Objects `LIVE` and `NEXT_CACHE_DO_QUEUE`, Vectorize `VECTORIZE` (`website-passages`), Workers AI `AI`, `send_email` `EMAIL`, Turnstile, Access on `/admin*`, image transformations on the zone. IDs are in `docs/infra.md`; secrets (`GITHUB_TOKEN`, `GITHUB_WEBHOOK_SECRET`, `TURNSTILE_SECRET`, `REVALIDATE_SECRET`, `ADMIN_EMAIL`) are set with `wrangler secret put`, never committed. Local values go in `.dev.vars` (ignored).
- **React 19 with the React Compiler.** Server components by default; `"use client"` only for an event handler or browser API.
- **Tailwind CSS v4** configured in CSS (`src/app/globals.css`) over `vendor/harpia/`, a pinned and unchanged copy of Harpia. No component library. Native `<dialog>`, `popover`, `<details>`.
- **TypeScript 7**, strict. **Biome** for lint and format (typescript-eslint doesn't support TypeScript 7). **Vitest** for logic in Node (D1 SQL runs on `node:sqlite` through `tests/helpers/d1.ts`); **Playwright** with axe against the built Worker.
- **Pictures** are rendered from `art/render.cpp` and committed, so a build doesn't need clang. See `art/README.md`. The home page then draws its picture live (`src/lib/strands/`), with WebGPU or else WebGL 2, loaded after the page: `cables.ts` moves the strands, `shading.ts` lights them for both engines in one GLSL dialect that `toWgsl` translates, and `page.ts` ties them to the pointer, the theme and the screen.
- **Deploys:** Cloudflare Workers Builds is connected to `vx9k/website`. A push to `main` runs `pnpm build` then `pnpm opennextjs-cloudflare deploy` (which also fills the remote page cache); other branches get a preview (`pnpm wrangler preview`). A deploy doesn't apply D1 migrations: apply them first. The Worker is named `website`; `wrangler.jsonc`'s `name` must match. Build commands use `pnpm wrangler …`, never `npx`.

## Commands

```sh
pnpm install        # pnpm only; the lockfile is committed
pnpm dev            # next dev
pnpm build          # Harpia, content, share images, then opennextjs-cloudflare build
pnpm preview        # the built Worker with remote AI (needs a Cloudflare login);
                    # without one, pnpm wrangler dev --local serves it as e2e does
pnpm format:check   # Biome
pnpm lint           # Biome
pnpm typecheck      # tsc --noEmit
pnpm test           # Vitest
pnpm test:e2e       # Seeds the local data (e2e/seed.sh), then Playwright against the built
                    # Worker. Copy .dev.vars.example to .dev.vars, and build first with
                    # NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA (test key)
                    # and NEXT_PUBLIC_CF_ANALYTICS_TOKEN= (no beacon)
pnpm wrangler d1 migrations apply website --local
```

CI (`.github/workflows/ci.yml`) runs actionlint and zizmor on the workflows, then `format:check`, `lint`, `typecheck`, `test`, `build` and `test:e2e`, and a dependency review on PRs. All must pass. Work on a branch, open a PR, check CI and the preview.

## Agent-facing site

The site is meant to read well to agents, aiming at every Cloudflare Agent Readiness check (isitagentready.com, `content` profile) that applies to a content site:

- Every page has a Markdown twin in its own language: `Accept: text/markdown` (preferred at least as much as HTML) or the path plus `.md`. Responses carry `Content-Type: text/markdown`, `Vary: Accept`, `x-markdown-tokens`. Twins are built from the same data as the pages; never hand-write one.
- `/llms.txt`, `/llms-full.txt`, `/robots.txt` with Content Signals (`search=yes, ai-input=yes, ai-train=no`, vx's choice), `/sitemap.xml` with both languages, `Link` headers, JSON-LD.
- A read-only API (`/api/projects`, `/api/projects/{slug}`, `/api/contributions`, `/api/activity`, `/api/guestbook`, `/api/search`) described by `/openapi.json` and `/.well-known/api-catalog`; a read-only MCP server at `/mcp` with its server card; an Agent Skills index at `/.well-known/agent-skills/index.json`. Nothing lets an agent write: the guestbook, the contact form and questions to the model are for people, behind Turnstile.

When you add a page, add its twin, its sitemap entry and its `llms.txt` line in the same change.

## What visitors send

- **Guestbook:** Turnstile, then validation (name 1–40, note 1–280, website `https://` only), then the profanity mask (obscenity), then Llama Guard on the original text. Clean notes publish at once, masked. A note is held when Llama Guard says unsafe, when it contains a link, or when the model call fails; holding sends at most one alert an hour from `queue@mail.kthread.dev` to `ADMIN_EMAIL`.
- **Contact:** Turnstile, validation, then an email from `contact@mail.kthread.dev` to `ADMIN_EMAIL` with the visitor as `Reply-To`. Nothing is stored but how many were sent today; after 40 the form says to come back tomorrow.
- **Questions:** Turnstile, then the model, which sees only the site's own passages, speaks about vx and never as vx, and says so when the site doesn't have the answer. Its text is rendered as text.
- **Reactions:** a fixed set of three, over the live socket, once per open page, note and reaction.
- **GitHub's webhook** (`/api/github`) is checked against `GITHUB_WEBHOOK_SECRET` before anything in it is read.
- `/admin` is behind Cloudflare Access and also verifies the Access JWT itself, because a request could arrive by another route, such as a branch preview. `workers_dev` stays off.

## Accessibility

WCAG 2.2 AA at 1440×900, 1366×768, 1920×1080, 768×1024, 390×844 and 375×667, in both themes and both languages, with no sideways scroll: landmarks, one `h1` per page inside `main`, a heading outline without gaps, a skip link, visible focus everywhere, targets of at least 24 px, `alt` text on pictures, `prefers-reduced-motion` removing every transition, no single-key shortcuts. Text contrast at least 4.5:1, also over pictures, which `e2e/picture.spec.ts` and `e2e/strands.spec.ts` measure. What moves by itself for longer than five seconds has a pause button.

## Security

Every response carries the headers from `src/lib/headers.ts`: a CSP with a per-response nonce and `'strict-dynamic'` (never `'unsafe-inline'` for scripts), allowing Turnstile (`challenges.cloudflare.com`) and Web Analytics (`cloudflareinsights.com`); HSTS (two years, subdomains, not preloaded); `nosniff`; `X-Frame-Options: DENY`; a strict Referrer-Policy and Permissions-Policy; COOP. What visitors and the model write is rendered as text, never as HTML. After any change, load `/`, `/guestbook`, `/contact` and a 404 with the console open and check for CSP errors.

GitHub: secret scanning and push protection are on; a ruleset blocks force pushes to `main` and deleting it; CodeQL default setup scans on push; Dependabot proposes updates after a seven-day cooldown.

## Agent tooling

- **Skills** in `.claude/skills/`: `design-language` (Harpia on this site: surfaces, tokens, type, pictures, motion, copy in both languages, and how to add anything). Use it for any visual or copy change.
- **MCP servers** in `.mcp.json`, enabled in `.claude/settings.json`: Cloudflare's API server (`https://mcp.cloudflare.com/mcp`; sign in once through `/mcp`) for Workers, KV, D1, Vectorize, DNS, Access and builds, and `next-devtools-mcp`, which connects to a running `pnpm dev`.
- Work in a single session; don't spawn subagents unless vx asks.

## Code style

- Small, focused files; one responsibility each. Logic in `src/lib/` behind interfaces Vitest can fake; components thin.
- Tailwind classes inline, Harpia's names (`bg-plate`, `text-dim`, `border-line`), `gap-*` over `space-*`, `size-*` for squares.
- Semantic HTML over `div`s. Comments explain why, in plain sentences.
- Copy lives in `src/lib/i18n/` and `content/`: sentence case, active voice, plain words, no exclamation marks, no em dashes, no marketing words ("elevate", "seamless", "unleash").
- Commit messages: a short imperative summary line, then a body that explains the change.

## Licence

AGPL-3.0-or-later, as Harpia is. The foot of every page links the source.
