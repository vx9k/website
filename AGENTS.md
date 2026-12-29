# kthread.dev

The personal site of vx ([github.com/vx9k](https://github.com/vx9k)), served at [kthread.dev](https://kthread.dev). It shows vx's own public work with screenshots, GitHub figures that refresh daily, a view counter and a guestbook, in a dark, minimal look ("direction C"). It runs on Cloudflare Workers through OpenNext, on free plans only.

The approved design is `docs/superpowers/specs/2026-12-15-kthread-dev-design.md`; the build plan is `docs/superpowers/plans/2026-12-15-kthread-dev.md`. Read both before starting work. Where this file and the design differ, this file wins; update both together.

**State (2026-12-15):** launched. The plan's Tasks 1 to 14 are merged and live on kthread.dev; of Task 15, the Agent Readiness scan and the guestbook alert check remain. Where the build departed from the design, `docs/infra.md` says so under Decisions.

## Rules

- **Free plans only.** Nothing that needs Workers Paid or a paid zone plan. When a free allowance runs out, the feature pauses (the counter stops counting, notes are held); nothing bills and no page breaks. Free limits that shape the code: 100,000 Worker requests and 10 ms CPU per request; KV 1,000 writes a day (KV holds the daily GitHub data and OpenNext's page cache, which writes only when a page renders again); D1 5M rows read and 100k written a day; Workers AI 10,000 neurons a day; 5,000 image transformations a month.
- **Never touch vx's mail.** `kthread.dev`'s MX, SPF, DKIM and DMARC records belong to iCloud. Email Routing lives on `mail.kthread.dev` only. Check `dig MX kthread.dev` before and after any DNS or email change.
- **vx's email address never goes in the repository**, which is public: not in code, config, tests, docs or commit messages. It lives in the Worker secret `ADMIN_EMAIL`. Tests use `admin@example.com`.
- **Only vx's own public work.** Projects: Hemalith (lead), wt-nix. "Also public": `nix`, `dots`, `nvim`. Plus the repos in the `apexsur` organization that vx has commits in, each with vx's share of the commits ("446 of 815 commits by me"), found by the cron; repos without vx's commits, forks and `.github` stay off. No client sites, no other people's work.
- **Only true claims.** Descriptions come from GitHub or from vx; figures come from the GitHub API. Text vx hasn't written yet stays a visible `[slot]`. Don't invent copy about vx.
- **Privacy.** No cookies of the site's own on public pages, no stored IP addresses, nothing on the visitor's device. Cloudflare Web Analytics is the only analytics.
- **Latest versions of everything**, looked up (`npm view <pkg> version`, GitHub releases), never assumed. Pin GitHub Actions to the latest release's commit SHA. When the latest releases conflict, pick the combination that keeps the most at latest and write down why (the plan's Tech Stack does this for Biome and Vitest).
- **Ask before** deploying to production, merging to `main`, changing DNS, or deleting any Cloudflare or GitHub resource.

## Stack

- **Next.js 16 (App Router) on Cloudflare Workers via `@opennextjs/cloudflare`.** This Next version has breaking changes from older training data: read `node_modules/next/dist/docs/` and OpenNext's Cloudflare docs before writing code. `next dev` may append a managed block to this file; leave it.
- **A custom Worker entry, `src/worker.ts`,** wraps OpenNext's handler: the `/admin` Access check, security headers and a per-response CSP nonce (added with `HTMLRewriter`, after the cache), Markdown negotiation, `/mcp` (`src/mcp.ts`), and the daily cron (`0 6 * * *`), which refreshes KV and revalidates the pages in-process.
- **Build-time values:** `next build` reads `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `NEXT_PUBLIC_CF_ANALYTICS_TOKEN`; the defaults are the production values, and an empty analytics token means no beacon. `pnpm build` first generates `src/generated/projects.ts` from `content/projects/*.md` and renders the share images into `public/og` (ignored by git).
- **Caching:** OpenNext's KV incremental cache (R2 needs a payment method on file, so it isn't used), D1 tag cache and Durable Object queue. Pages render once and are revalidated by tag (`github`, `guestbook`). A build can't read KV or D1, so its pages have no figures or notes; the Worker revalidates them once per deployed version (`src/lib/after-deploy.ts`). Only the counter, guestbook posts, `/admin` and the APIs run per request.
- **Bindings:** KV `GITHUB` (GitHub data, key `github:v1`), D1 `DB` (views, notes, alerts, OpenNext tags), KV `NEXT_INC_CACHE_KV` (OpenNext cache), Workers AI `AI` (`@cf/meta/llama-guard-3-8b`), `send_email` `EMAIL`, Turnstile, Access on `/admin*`, image transformations on the zone. IDs are in `docs/infra.md`; secrets (`GITHUB_TOKEN`, `TURNSTILE_SECRET`, `REVALIDATE_SECRET`, `ADMIN_EMAIL`) are set with `wrangler secret put`, never committed. Local values go in `.dev.vars` (ignored).
- **React 19 with the React Compiler.** Server components by default; `"use client"` only for an event handler or browser API (the guestbook form, the view beacon).
- **Tailwind CSS v4** configured in CSS (`@theme` in `src/app/globals.css`), no component library. Native `<dialog>`, `popover`, `<details>`.
- **TypeScript 7**, strict. **Biome** for lint and format (typescript-eslint doesn't support TypeScript 7). **Vitest** for logic in Node (D1 SQL runs on `node:sqlite` through `tests/helpers/d1.ts`); **Playwright** with axe against `pnpm preview`.
- **Deploys:** Cloudflare Workers Builds is connected to `vx9k/website`. A push to `main` runs `pnpm build` then `pnpm opennextjs-cloudflare deploy` (which also fills the remote page cache); other branches get a preview (`pnpm wrangler preview`). The Worker is named `website`; `wrangler.jsonc`'s `name` must match. Build commands use `pnpm wrangler …`, never `npx`.

## Commands

```sh
pnpm install        # pnpm only; the lockfile is committed
pnpm dev            # next dev
pnpm build          # content, share images, then opennextjs-cloudflare build
pnpm preview        # the built Worker with remote AI (needs a Cloudflare login);
                    # without one, pnpm wrangler dev --local serves it as e2e does
pnpm format:check   # Biome
pnpm lint           # Biome
pnpm typecheck      # tsc --noEmit
pnpm test           # Vitest
pnpm test:e2e       # Playwright against the built Worker; build first with
                    # NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA (test key)
                    # and NEXT_PUBLIC_CF_ANALYTICS_TOKEN= (no beacon)
pnpm wrangler d1 migrations apply website --local
```

CI (`.github/workflows/ci.yml`) runs actionlint and zizmor on the workflows, then `format:check`, `lint`, `typecheck`, `test`, `build` and `test:e2e`, and a dependency review on PRs. All must pass. Work on a branch, open a PR, check CI and the preview.

## Agent-facing site

The site is meant to read well to agents, aiming at every Cloudflare Agent Readiness check (isitagentready.com, `content` profile) that applies to a content site:

- Every page has a Markdown twin: `Accept: text/markdown` (preferred at least as much as HTML) or the path plus `.md`. Responses carry `Content-Type: text/markdown`, `Vary: Accept`, `x-markdown-tokens`. Twins are built from the same data as the pages; never hand-write one.
- `/llms.txt`, `/llms-full.txt`, `/robots.txt` with Content Signals (`search=yes, ai-input=yes, ai-train=no`, vx's choice), `/sitemap.xml`, `Link` headers, JSON-LD.
- A read-only API (`/api/projects`, `/api/projects/{slug}`, `/api/contributions`, `/api/guestbook`) described by `/openapi.json` and `/.well-known/api-catalog`; a read-only MCP server at `/mcp` with its server card; an Agent Skills index at `/.well-known/agent-skills/index.json`. Nothing lets an agent write; signing the guestbook stays a human, Turnstile-checked action.

When you add a page, add its twin, its sitemap entry and its `llms.txt` line in the same change.

## Guestbook moderation

Turnstile, then validation (name 1–40, note 1–280, website `https://` only), then the profanity mask (obscenity), then Llama Guard on the original text. Clean notes publish at once, masked. A note is held when Llama Guard says unsafe, when it contains a link, or when the model call fails; holding sends at most one alert an hour from `queue@mail.kthread.dev` to `ADMIN_EMAIL`. `/admin` is behind Cloudflare Access and also verifies the Access JWT itself, because a request could arrive by another route. `workers_dev` and preview URLs stay off for that reason.

## Accessibility

WCAG 2.2 AA at 1440×900, 1366×768, 1920×1080, 768×1024, 390×844 and 375×667, with no sideways scroll: landmarks, one `h1` per page, a heading outline without gaps, a skip link, visible focus everywhere, targets of at least 24 px, real `alt` text on screenshots, `prefers-reduced-motion` removing every transition. Text contrast at least 4.5:1; the design tokens are chosen for it (see the `design-language` skill).

## Security

Every response carries the headers from `src/lib/headers.ts`: a CSP with a per-response nonce and `'strict-dynamic'` (never `'unsafe-inline'` for scripts), allowing Turnstile (`challenges.cloudflare.com`) and Web Analytics (`cloudflareinsights.com`); HSTS (two years, subdomains, not preloaded); `nosniff`; `X-Frame-Options: DENY`; a strict Referrer-Policy and Permissions-Policy; COOP. Guestbook text is rendered as text, never as HTML. After any change, load `/`, `/guestbook` and a 404 with the console open and check for CSP errors.

GitHub: secret scanning and push protection are on; a ruleset blocks force pushes to `main` and deleting it; CodeQL default setup scans on push; Dependabot proposes updates after a seven-day cooldown.

## Agent tooling

- **Skills** in `.claude/skills/`: `design-language` (the look, tokens, type, components, motion, copy and how to add anything). Use it for any visual or copy change.
- **MCP servers** in `.mcp.json`, enabled in `.claude/settings.json`: Cloudflare's API server (`https://mcp.cloudflare.com/mcp`; sign in once through `/mcp`) for Workers, KV, D1, R2, DNS, Access and builds, and `next-devtools-mcp`, which connects to a running `pnpm dev`.
- Work in a single session; don't spawn subagents unless vx asks.

## Code style

- Small, focused files; one responsibility each. Logic in `src/lib/` behind interfaces Vitest can fake; components thin.
- Tailwind classes inline, semantic tokens (`bg-bg`, `text-muted`, `border-line`), `gap-*` over `space-*`, `size-*` for squares.
- Semantic HTML over `div`s. Comments explain why, in plain sentences.
- Copy: sentence case, active voice, plain words, no exclamation marks, no em dashes, no marketing words ("elevate", "seamless", "unleash").
- Commit messages: a short imperative summary line, then a body that explains the change.
