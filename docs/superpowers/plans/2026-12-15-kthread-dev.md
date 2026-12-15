# kthread.dev Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build vx's new site: a dark, minimal Next.js portfolio on Cloudflare Workers with GitHub figures from KV, a view counter and a moderated guestbook in D1, resized screenshots, and a full set of agent-facing endpoints, all on free plans.

**Architecture:** Next.js (App Router) built by `@opennextjs/cloudflare` into the existing Worker `website`. A custom Worker entry (`src/worker.ts`) wraps OpenNext's handler: it adds security headers and a per-response CSP nonce with `HTMLRewriter`, answers Markdown negotiation, serves `/mcp`, and runs the daily cron. Pages are cached by OpenNext (R2 incremental cache, D1 tag cache, Durable Object queue) and revalidated by tag; only the counter, the guestbook, the admin page and the APIs run per request. Pure logic lives in `src/lib/` behind small interfaces so Vitest can test it in Node.

**Tech Stack (latest releases on 2026-12-15):** Node 26.15.0, pnpm 12.29.0, Next 16.5.1, React 19.3.1, `@opennextjs/cloudflare` 1.21.0, wrangler 4.173.1, Tailwind CSS 4.3.5 (`@tailwindcss/postcss` 4.3.5), TypeScript 7.0.2, Biome 2.6.11, Vitest 5.1.2, Playwright 1.66.0 with `@axe-core/playwright` 4.14.1, `geist` 1.10.0, `obscenity` 0.4.6, `agents` 0.36.2 (MCP), `zod` 4.6.7, `jose` 6.3.1, `yaml` 2.9.1 and `marked` 18.4.2 (build time only), `@cloudflare/workers-types` 5.20261214.1. Before installing, check each is still the latest (`npm view <pkg> version`) and take the newest. Two deliberate choices forced by the latest releases: Biome instead of typescript-eslint (which supports TypeScript only below 6.1), and Vitest in Node instead of `@cloudflare/vitest-pool-workers` (which needs Vitest 4).

**Spec:** `docs/superpowers/specs/2026-12-15-kthread-dev-design.md`

## Global Constraints

- Free plans only. No binding, feature or setting that needs Workers Paid or a paid zone plan.
- Never touch the MX, SPF, DKIM or DMARC records on `kthread.dev` (iCloud mail). Email Routing goes on `mail.kthread.dev` only.
- Only vx's own public work: Hemalith (lead) and wt-nix as projects; `nix`, `dots`, `nvim` as the "Also public" line. No client sites or other people's work.
- vx's email address never appears in the repository (it is public). It lives in the Worker secret `ADMIN_EMAIL`, set by vx; code and tests read it from `env` or use `admin@example.com`.
- No cookies of the site's own on public pages, no stored IP addresses, nothing written to the visitor's device. Cloudflare Web Analytics is the only analytics.
- Colours, all text at WCAG AA 4.5:1 on the background: `--color-bg #0b0b0c`, `--color-fg #e9e7e2`, `--color-muted #8b8a86` (5.7:1), `--color-line #232326`, `--color-line-strong #3a3a3e`, `--color-flag #d9a25b`. The mockup's darker grey `#5f5e5a` fails AA (3.0:1) and is not used for text.
- One face, Geist (`geist` package through `next/font`). No component library; native `<dialog>`, `popover`, `<details>`.
- Guestbook: name 1–40 characters, website optional and `https://` only, note 1–280 characters. Notes render as text, never HTML. Website links get `rel="nofollow ugc noopener"`.
- Moderation model `@cf/meta/llama-guard-3-8b`. A note is held if Llama Guard says `unsafe`, if it contains a URL, or if the model call fails.
- Alerts go from `queue@mail.kthread.dev` to `ADMIN_EMAIL`, at most one per hour.
- Content Signals: `search=yes, ai-input=yes, ai-train=no`.
- No per-request work on cached pages beyond the Worker wrapper; per-request nonces are added by `HTMLRewriter` after the cache, never by Next.
- Package scripts CI calls: `format:check`, `lint`, `typecheck`, `test`, `build`. Add `test:e2e` for Playwright.
- Commit after each task with a short imperative summary and an explanatory body, ending with the `Co-Authored-By` line in use.

## Review Focus

1. **A note that mixes masked profanity with a link or a slur.** Expected: masked text is stored, the note is held (link or `unsafe`), never published. Test in Task 7 (`holds a profane note that also has a link`).
2. **Workers AI over its daily allowance or erroring.** Expected: the note is held with reason `unchecked`, the visitor sees the "waiting" message, no 500. Test in Task 7 (`holds when the classifier throws`).
3. **`/admin` reached without Cloudflare Access**, for example through a `workers.dev` or preview URL. Expected: 403 unless a valid Access JWT for `ADMIN_EMAIL` is present; `workers_dev` and preview URLs are off. Test in Task 10 (`rejects a request with no Access JWT`, `rejects a JWT for another email`).
4. **`Accept` headers that list Markdown but prefer HTML**, as browsers' wildcards do (`text/html,*/*;q=0.8`). Expected: HTML. Only an explicit `text/markdown` with q at least as high as `text/html` gets Markdown. Test in Task 12 (`browser Accept gets HTML`).
5. **GitHub API failing or rate-limited during the cron.** Expected: the previous KV value is kept, the error is logged, pages keep rendering last good figures; with no value yet, pages render without figures. Test in Task 4 (`keeps the old value when the fetch fails`, `renders without figures when KV is empty`).

---

### Task 1: Provision Cloudflare and GitHub

No code; done through the Cloudflare API (MCP `execute`) and `gh`. Record every ID in `docs/infra.md` (no secrets and no email addresses in it).

**Files:**
- Create: `docs/infra.md`

- [ ] **Step 1: Create the data stores.** KV namespace `website-github`; D1 database `website`; R2 bucket `website-cache`. Verify each with a GET.
- [ ] **Step 2: Turnstile widget** `kthread.dev guestbook`, mode `managed`, domains `kthread.dev` and `localhost`. Keep the sitekey for `NEXT_PUBLIC_TURNSTILE_SITE_KEY`; store the secret as `TURNSTILE_SECRET`.
- [ ] **Step 3: Image transformations** enabled on the `kthread.dev` zone (free tier), restricted to same-origin sources.
- [ ] **Step 4: Email.** Enable Email Routing on `mail.kthread.dev`; confirm Cloudflare added records only under `mail.kthread.dev` and `cf-bounce.mail.kthread.dev`; list `kthread.dev`'s MX before and after and confirm they are identical. Add vx's address (given in conversation, not written to the repo) as a destination address; vx clicks the verification link.
- [ ] **Step 5: Access.** Zero Trust free plan (`teams_free`) if not active; a self-hosted Access application for `kthread.dev/admin*` with a policy allowing only vx's address (one-time PIN login). Record the team domain and the application's AUD tag.
- [ ] **Step 6: Web Analytics.** Turn off auto-install for `kthread.dev` (the beacon will be added by the page with a nonce); record the site token.
- [ ] **Step 7: GitHub token.** Ask vx for a fine-grained token with public, read-only access; store it later as `GITHUB_TOKEN`.
- [ ] **Step 8: Verify** `curl -sI https://kthread.dev` still returns 200 and `dig MX kthread.dev` still lists iCloud.
- [ ] **Step 9: Commit** `docs/infra.md`.

### Task 2: Scaffold the app on OpenNext

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `.node-version` (`26.15.0`), `tsconfig.json`, `biome.json`, `next.config.ts`, `postcss.config.mjs`, `open-next.config.ts`, `wrangler.jsonc`, `vitest.config.ts`, `playwright.config.ts`, `src/worker.ts`, `src/env.d.ts`, `src/lib/env.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `tests/smoke.test.ts`, `e2e/smoke.spec.ts`
- Modify: `.github/dependabot.yml` (add an `npm` entry: weekly, grouped, `cooldown: default-days: 7`), `.github/workflows/ci.yml` (a Playwright step running `pnpm test:e2e` after Build, installing Chromium with `pnpm exec playwright install --with-deps chromium`)

**Interfaces:**
- Produces: `Env` (in `src/env.d.ts`) with bindings `GITHUB: KVNamespace`, `DB: D1Database`, `NEXT_INC_CACHE_R2_BUCKET: R2Bucket`, `AI: Ai`, `EMAIL: SendEmail`, `ASSETS: Fetcher`; secrets `GITHUB_TOKEN`, `TURNSTILE_SECRET`, `REVALIDATE_SECRET`, `ADMIN_EMAIL`; vars `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `ALERT_FROM` (`queue@mail.kthread.dev`), `SITE_URL` (`https://kthread.dev`), `CF_ANALYTICS_TOKEN`.
- Produces: `getEnv(): Env` in `src/lib/env.ts`, wrapping `getCloudflareContext().env`.
- Produces: `src/worker.ts` default export `{ fetch, scheduled }` that calls OpenNext's handler from `.open-next/worker.js`, and re-exports OpenNext's Durable Object classes.

- [ ] **Step 1: Write `tests/smoke.test.ts`** (`it("runs", () => expect(1 + 1).toBe(2))`) and `e2e/smoke.spec.ts` (home returns 200 and has one `h1`).
- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL (no package.json or Vitest yet).
- [ ] **Step 3: Scaffold.** `package.json` with `"packageManager": "pnpm@12.29.0"`, `"type": "module"`, exact versions from the Tech Stack, scripts: `dev` (`next dev`), `build` (`opennextjs-cloudflare build`), `preview` (`opennextjs-cloudflare preview`), `deploy` (`opennextjs-cloudflare deploy`), `format:check` (`biome format .`), `lint` (`biome lint .`), `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `test:e2e` (`playwright test`), `cf-typegen` (`wrangler types`). `wrangler.jsonc`: `name: "website"`, `main: "src/worker.ts"`, a `compatibility_date` no newer than the installed `workerd`, `compatibility_flags: ["nodejs_compat"]`, `assets` bound as `ASSETS` with `directory: ".open-next/assets"`, `workers_dev: false`, `preview_urls: false`, the Custom Domain route `kthread.dev`, `observability.enabled: true`, `triggers.crons: ["0 6 * * *"]`, every binding above with the IDs from `docs/infra.md`, `send_email` named `EMAIL` without a fixed destination (the address comes from `ADMIN_EMAIL`), the `ai` binding, and the Durable Object bindings and SQLite migration OpenNext's queue needs. `open-next.config.ts`: R2 incremental cache, D1 tag cache, Durable Object queue, cache interception on. `next.config.ts`: React Compiler on, `images.loader: "custom"` with `loaderFile: "./src/lib/image-loader.ts"` (Task 3 fills it). Read `node_modules/next/dist/docs/` and OpenNext's Cloudflare docs for the exact names before writing.
- [ ] **Step 4: Run** `pnpm install && pnpm test && pnpm format:check && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e`. Expected: all pass; `pnpm preview` serves `/`.
- [ ] **Step 5: Commit.**

### Task 3: Design system, layout and the image loader

**Files:**
- Modify: `src/app/globals.css`, `src/app/layout.tsx`
- Create: `src/components/nav.tsx`, `src/components/footer.tsx`, `src/components/banner.tsx`, `src/components/screenshot-dialog.tsx`, `src/lib/image-loader.ts`, `tests/image-loader.test.ts`, `e2e/a11y.spec.ts`

**Interfaces:**
- Produces: Tailwind tokens `bg`, `fg`, `muted`, `line`, `line-strong`, `flag` (colours from Global Constraints) and `font-sans` (Geist).
- Produces: `imageLoader({ src, width, quality }: ImageLoaderProps): string` (default export).
- Produces: `<Nav current?: "work" | "guestbook" />`, `<Footer views?: number />`, `<Banner src: string; alt: string; size: "lead" | "card" | "header"; priority?: boolean />`, `<ScreenshotDialog images: { src: string; alt: string }[] />`.

- [ ] **Step 1: Write `tests/image-loader.test.ts`:** `imageLoader({ src: "/work/hemalith/banner.png", width: 1200, quality: 80 })` returns `"/cdn-cgi/image/width=1200,quality=80,format=auto/work/hemalith/banner.png"`; with no quality, `quality=75`; when `process.env.NODE_ENV === "development"` it returns `src` unchanged.
- [ ] **Step 2: Run** `pnpm test tests/image-loader.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the loader, the tokens in `globals.css` (`@theme`), the soft top-left glow as a background on `body`, Geist through `next/font`, the skip link, `<Nav>`, `<Footer>`, `<Banner>` (framed, bottom fade into `bg`, hover lifts 2px and brightens, `motion-safe:` only), `<ScreenshotDialog>` (native `<dialog>` opened by `command="show-modal"`/`commandfor`; Esc and a Close button close it).
- [ ] **Step 4: Write `e2e/a11y.spec.ts`:** axe finds no violations on `/` at 1440×900 and 390×844; Tab reaches the skip link first and every link shows a visible focus outline.
- [ ] **Step 5: Run** `pnpm test && pnpm build && pnpm test:e2e`. Expected: PASS.
- [ ] **Step 6: Commit.**

### Task 4: Projects and GitHub data

**Files:**
- Create: `content/projects/hemalith.md`, `content/projects/wt-nix.md`, `public/work/hemalith/` and `public/work/wt-nix/` (placeholder banners: solid-gradient PNGs whose alt text says they are placeholders), `scripts/content.mjs`, `src/generated/projects.ts` (generated, committed), `src/lib/projects.ts`, `src/lib/github/types.ts`, `src/lib/github/fetch.ts`, `src/lib/github/store.ts`, `src/lib/cron.ts`, `src/app/api/revalidate/route.ts`, `src/app/work/[slug]/page.tsx`, `tests/projects.test.ts`, `tests/github.test.ts`, `e2e/pages.spec.ts`
- Modify: `src/app/page.tsx`, `src/worker.ts` (`scheduled` calls `runCron`), `package.json` (`prebuild` runs `scripts/content.mjs`)

**Interfaces:**
- Produces: `type Project = { slug: string; title: string; repo: string; order: number; description: string; banner: { src: string; alt: string }; screenshots: { src: string; alt: string }[]; bodyHtml: string; bodyMarkdown: string; tags: string[] }`.
- Produces: `getProjects(): Project[]` (sorted by `order`), `getProject(slug: string): Project | undefined`, `ALSO_PUBLIC = ["nix", "dots", "nvim"] as const`.
- Produces: `type RepoFigures = { name: string; stars: number; language: string | null; pushedAt: string; commits: number; latestRelease: { tag: string; url: string } | null; url: string }`, `type GithubData = { fetchedAt: string; repos: Record<string, RepoFigures>; contributionsThisYear: number }`.
- Produces: `fetchGithubData(token: string, user: "vx9k", repos: string[], fetchImpl?: typeof fetch): Promise<GithubData>`; `readGithubData(kv: KVNamespace): Promise<GithubData | null>`; `writeGithubData(kv: KVNamespace, data: GithubData): Promise<void>` (key `github:v1`); `runCron(env: Env, revalidate: () => Promise<void>): Promise<"updated" | "kept">`; cache tag `"github"`.

- [ ] **Step 1: Write `tests/projects.test.ts`:** two projects, Hemalith first; `getProject("wt-nix")?.repo === "wt-nix"`; every project's `repo` is one of `hemalith`, `wt-nix`; every banner and screenshot has non-empty `alt`.
- [ ] **Step 2: Write `tests/github.test.ts`** with a fake `fetchImpl` returning recorded REST and GraphQL fixtures: `fetchGithubData` maps stars, language, `pushed_at`, latest release and the contribution total; `runCron` writes, returns `"updated"` and calls `revalidate` once; `keeps the old value when the fetch fails` (fetch rejects → KV unchanged, returns `"kept"`, `revalidate` not called); a 403 rate-limit response is treated as a failure.
- [ ] **Step 3: Run** `pnpm test`. Expected: FAIL.
- [ ] **Step 4: Implement.** `scripts/content.mjs` reads `content/projects/*.md` (front matter with `yaml`, body with `marked`) and writes `src/generated/projects.ts`. Hemalith's and wt-nix's descriptions are their GitHub descriptions verbatim; their bodies are `[vx's write-up goes here.]`. `fetchGithubData` uses REST for repos and releases and GraphQL for the commit count and `contributionsCollection`. `/api/revalidate` accepts `POST` with `Authorization: Bearer ${REVALIDATE_SECRET}` and calls `revalidateTag("github")`, else 401. The cron calls it through OpenNext's handler in-process, not over the network. Home and project pages read KV with the `github` tag and render per the spec's Pages section (home: heading slot `[Your one line.]`, Hemalith lead banner, wt-nix card, "Also public" line linking to GitHub, contributions this year; project: banner header, tags, write-up, links, activity, `<ScreenshotDialog>`). `generateStaticParams` returns both slugs; unknown slugs 404.
- [ ] **Step 5: Write `e2e/pages.spec.ts`:** `/` lists Hemalith before wt-nix and no other project cards; `/work/hemalith` has `h1` "Hemalith" and a Source link to `https://github.com/vx9k/hemalith`; `/work/nope` is 404; `renders without figures when KV is empty` (no stars text, page still 200).
- [ ] **Step 6: Run** `pnpm test && pnpm build && pnpm test:e2e`. Expected: PASS.
- [ ] **Step 7: Commit.**

### Task 5: Database and view counter

**Files:**
- Create: `migrations/0001_init.sql`, `tests/helpers/d1.ts`, `src/lib/views.ts`, `src/lib/bots.ts`, `src/app/api/views/route.ts`, `src/components/view-beacon.tsx`, `tests/views.test.ts`
- Modify: `src/components/footer.tsx`, `src/app/layout.tsx`

**Interfaces:**
- Produces: tables `views(path TEXT, day TEXT, count INTEGER, PRIMARY KEY(path, day))`, `notes(id TEXT PRIMARY KEY, name TEXT, website TEXT, body TEXT, created_at TEXT, status TEXT CHECK(status IN ('published','held','deleted')), reason TEXT)` with an index on `(status, created_at)`, `alerts(id INTEGER PRIMARY KEY CHECK(id = 1), last_sent TEXT)`.
- Produces: `createTestD1(): D1Database` (test helper over `node:sqlite`, applies `migrations/*.sql`; implements `prepare`, `bind`, `first`, `all`, `run`, `batch`).
- Produces: `recordView(db: D1Database, path: string, day: string): Promise<void>`, `totalViews(db: D1Database): Promise<number>`, `viewsSince(db: D1Database, day: string): Promise<number>`, `isBot(userAgent: string | null): boolean`.
- Produces: `POST /api/views` with JSON `{ path: string }` → 204; `GET /api/views` → `{ total: number }`.

- [ ] **Step 1: Write `tests/views.test.ts`:** two `recordView` calls on the same path and day → one row with `count 2`; `totalViews` sums all rows; `viewsSince("2026-12-01")` excludes earlier days; `isBot("Googlebot/2.1")` true, a Chrome UA false, `null` true; the route rejects a path not starting with `/` or longer than 200 characters with 400.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** with `INSERT ... ON CONFLICT(path, day) DO UPDATE SET count = count + 1`. `<ViewBeacon>` is a client component: after load it calls `navigator.sendBeacon("/api/views", ...)` and fetches the total for the footer; no storage, no cookies. A D1 error in the route is logged and returns 204, so the page never breaks.
- [ ] **Step 4: Run** `pnpm wrangler d1 migrations apply website --local`, then `pnpm test && pnpm build && pnpm test:e2e`. Expected: PASS; the footer shows a number in preview.
- [ ] **Step 5: Commit.**

### Task 6: Turnstile verification

**Files:**
- Create: `src/lib/turnstile.ts`, `tests/turnstile.test.ts`

**Interfaces:**
- Produces: `verifyTurnstile(secret: string, token: string, fetchImpl?: typeof fetch): Promise<boolean>` (POST to `https://challenges.cloudflare.com/turnstile/v0/siteverify`).

- [ ] **Step 1: Write tests:** `success: true` → true; `success: false` → false; network error → false; empty token → false without a request.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit.**

### Task 7: Moderation

**Files:**
- Create: `src/lib/moderation/profanity.ts`, `src/lib/moderation/classify.ts`, `src/lib/moderation/moderate.ts`, `tests/moderation.test.ts`

**Interfaces:**
- Produces: `maskProfanity(text: string): string` (obscenity's English dataset and recommended transformers; each match replaced by its first letter followed by `*` for the rest).
- Produces: `type Verdict = { safe: true } | { safe: false; category: string }`; `classify(ai: Ai, text: string): Promise<Verdict>` calling `@cf/meta/llama-guard-3-8b` with `messages: [{ role: "user", content: text }]` and parsing `safe` or `unsafe\nS<n>` (codes mapped to lowercase names per Llama Guard 3's S1–S14 table, e.g. `S10` → `hate`).
- Produces: `type ModerationResult = { status: "published" | "held"; reason: string | null; body: string }`; `moderate(body: string, deps: { classify: (text: string) => Promise<Verdict> }): Promise<ModerationResult>`.

- [ ] **Step 1: Write tests:** `maskProfanity("this is fucking great")` → `"this is f****** great"`; clean text unchanged; `classify` parses `"safe"` and `"unsafe\nS10"` → `{ safe: false, category: "hate" }`; `moderate` publishes clean text with `reason null`; holds `unsafe` with the category; holds any text matching `https?://` or `www.` with reason `links`; `holds a profane note that also has a link` (body masked, status held); `holds when the classifier throws` (reason `unchecked`); the classifier always receives the original, unmasked text.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit.**

### Task 8: Guestbook

**Files:**
- Create: `src/lib/notes.ts`, `src/app/guestbook/page.tsx`, `src/app/guestbook/actions.ts`, `src/components/guestbook-form.tsx`, `tests/notes.test.ts`, `e2e/guestbook.spec.ts`

**Interfaces:**
- Consumes: `verifyTurnstile` (Task 6), `moderate` and `classify` (Task 7), `createTestD1` (Task 5).
- Produces: `type NoteInput = { name: string; website: string | null; body: string }`; `type PublishedNote = NoteInput & { id: string; createdAt: string }`; `validateNote(raw: FormData): { ok: true; note: NoteInput } | { ok: false; error: string }`; `insertNote(db: D1Database, note: NoteInput & { status: "published" | "held"; reason: string | null }, now: Date): Promise<string>` (id from `crypto.randomUUID()`); `listPublished(db: D1Database, limit?: number): Promise<PublishedNote[]>` (default 100); `listHeld(db: D1Database): Promise<(PublishedNote & { reason: string })[]>`; `setStatus(db: D1Database, id: string, status: "published" | "deleted"): Promise<void>`; `countByStatus(db: D1Database): Promise<Record<"published" | "held" | "deleted", number>>`; cache tag `"guestbook"`.
- Produces: server action `signGuestbook(prev: SignState, form: FormData): Promise<SignState>` with `type SignState = { state: "idle" | "published" | "held" | "error"; message?: string }`.

- [ ] **Step 1: Write `tests/notes.test.ts`:** limits from Global Constraints (a name of 0 or 41 characters rejected, a 281-character note rejected, an `http://` website rejected, `https://k.dev` accepted, a whitespace-only note rejected, leading and trailing whitespace trimmed); `listPublished` returns newest first and excludes held and deleted notes; `countByStatus` counts each.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** The action validates, checks Turnstile (`cf-turnstile-response`), runs `moderate` with the real `classify`, inserts, then calls `revalidateTag("guestbook")` if published or `sendQueueAlert` (Task 9; a no-op until then) if held, and returns the state. Messages: when published, the note appears in the list; when held, "Thanks. Your note is waiting for a quick look and will appear soon."; when Turnstile fails, "Couldn't confirm you're human. Try again." The form (client component, `useActionState`) loads Turnstile's script with the page's nonce and counts characters (`0 / 280`); everything but Turnstile works without JavaScript. The page per the spec: heading, the count of published notes, the form, the list with relative dates and website links.
- [ ] **Step 4: Write `e2e/guestbook.spec.ts`** with Turnstile's test keys (sitekey `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`) in `.dev.vars`: a valid note shows either the note or the held message (the AI binding may be unavailable locally, which holds it); a 281-character note shows the length error; the page has no axe violations.
- [ ] **Step 5: Run** `pnpm test && pnpm build && pnpm test:e2e`. Expected: PASS.
- [ ] **Step 6: Commit.**

### Task 9: Queue alerts

**Files:**
- Create: `src/lib/alerts.ts`, `tests/alerts.test.ts`
- Modify: `src/app/guestbook/actions.ts`

**Interfaces:**
- Produces: `sendQueueAlert(deps: { db: D1Database; send: (msg: { from: string; to: string; subject: string; text: string }) => Promise<void>; from: string; to: string; adminUrl: string }, note: { name: string; body: string; reason: string }, now: Date): Promise<"sent" | "skipped">`.

- [ ] **Step 1: Write tests** (with `to: "admin@example.com"`): the first call sends and stores `last_sent`; a second call 30 minutes later returns `"skipped"`; 61 minutes later it sends again; the text contains the note, the reason and `https://kthread.dev/admin`; a `send` failure is logged and returns `"skipped"` without throwing.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** The real `send` builds a MIME message for the `EMAIL` binding (`EmailMessage` from `cloudflare:email`), subject `Guestbook: a note is waiting`, `to` from `env.ADMIN_EMAIL`. Wire it into the action from Task 8.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit.**

### Task 10: Admin

**Files:**
- Create: `src/lib/access.ts`, `src/app/admin/page.tsx`, `src/app/admin/actions.ts`, `tests/access.test.ts`

**Interfaces:**
- Produces: `verifyAccess(headers: Headers, opts: { teamDomain: string; aud: string; email: string; jwks?: JWTVerifyGetKey }): Promise<boolean>` (verifies `Cf-Access-Jwt-Assertion` with `jose` against `https://<teamDomain>/cdn-cgi/access/certs`, checks `aud`, `iss` and that the `email` claim equals `opts.email`, which the app passes from `env.ADMIN_EMAIL`).
- Produces: server actions `approveNote(id: string)` and `deleteNote(id: string)`, each calling `verifyAccess` first.

- [ ] **Step 1: Write tests** with a local key pair and `createLocalJWKSet`: `rejects a request with no Access JWT`; `rejects a JWT for another email`; rejects a wrong `aud`; rejects an expired token; accepts a valid token for `admin@example.com`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** The page is dynamic (`export const dynamic = "force-dynamic"`, never cached) and returns 403 when `verifyAccess` fails. It shows, per the spec: counts (waiting, published, views in the last 30 days; "Blocked by Turnstile" only if Turnstile's free analytics API exposes it, otherwise dropped and noted in `docs/infra.md`), the held queue unmasked with the reason as a `flag`-coloured tag, Approve and Delete, and the published notes with Delete. Approving or deleting revalidates `"guestbook"`.
- [ ] **Step 4: Run** `pnpm test && pnpm build`. Expected: PASS; in preview `/admin` returns 403.
- [ ] **Step 5: Commit.**

### Task 11: Security headers, CSP nonce and analytics

**Files:**
- Create: `src/lib/headers.ts`, `tests/headers.test.ts`, `e2e/headers.spec.ts`
- Modify: `src/worker.ts`, `src/app/layout.tsx` (the Web Analytics beacon with `data-cf-beacon` and `CF_ANALYTICS_TOKEN`)

**Interfaces:**
- Produces: `securityHeaders(nonce: string): Record<string, string>`; `withNonce(response: Response, nonce: string): Response` (HTMLRewriter adds `nonce` to every `<script>` and sets the headers); `makeNonce(): string` (16 random bytes, base64).

- [ ] **Step 1: Write `tests/headers.test.ts`:** the CSP contains `script-src 'nonce-<n>' 'strict-dynamic'`, `default-src 'self'`, `frame-src https://challenges.cloudflare.com`, `connect-src 'self' https://cloudflareinsights.com`, `img-src 'self' data:`, `base-uri 'none'`, `form-action 'self'`, `frame-ancestors 'none'` and `object-src 'none'`, and `script-src` has no `'unsafe-inline'`; the headers include `Strict-Transport-Security: max-age=63072000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` turning off camera, microphone, geolocation and the other powerful features, and `Cross-Origin-Opener-Policy: same-origin`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement**; apply to every HTML response in `src/worker.ts`, and the headers without a nonce to everything else.
- [ ] **Step 4: Write `e2e/headers.spec.ts`:** `/`, `/guestbook` and a 404 load with no CSP violations in the console; every `<script>` carries the header's nonce; the nonce differs between two requests.
- [ ] **Step 5: Run** `pnpm test && pnpm build && pnpm test:e2e`. Expected: PASS.
- [ ] **Step 6: Commit.**

### Task 12: Markdown twins and discovery files

**Files:**
- Create: `src/lib/negotiate.ts`, `src/lib/markdown.ts`, `src/app/md/[[...path]]/route.ts`, `src/app/llms.txt/route.ts`, `src/app/llms-full.txt/route.ts`, `src/app/robots.txt/route.ts`, `src/app/sitemap.ts`, `src/components/json-ld.tsx`, `tests/negotiate.test.ts`, `tests/markdown.test.ts`, `e2e/agents.spec.ts`
- Modify: `src/worker.ts`, the home and project pages (JSON-LD)

**Interfaces:**
- Consumes: `Project` (Task 4), `GithubData` (Task 4), `PublishedNote` (Task 8).
- Produces: `prefersMarkdown(accept: string | null): boolean`; `markdownPathFor(pathname: string): string | null` (`/` → `/md`, `/work/hemalith` → `/md/work/hemalith`, `/guestbook` → `/md/guestbook`, others null; `/x.md` maps the same as `/x`, and `/index.md` as `/`).
- Produces: `homeMarkdown(projects: Project[], gh: GithubData | null): string`, `projectMarkdown(p: Project, gh: GithubData | null): string`, `guestbookMarkdown(notes: PublishedNote[]): string`, `llmsTxt(projects: Project[]): string`, `llmsFull(projects: Project[], gh: GithubData | null, notes: PublishedNote[]): string`, `estimateTokens(md: string): number` (`Math.ceil(md.length / 4)`), `linkHeader(pathname: string): string`.

- [ ] **Step 1: Write `tests/negotiate.test.ts`:** `text/markdown` → true; `text/markdown, text/html;q=0.9` → true; `text/html, text/markdown;q=0.5` → false; `browser Accept gets HTML` (`text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8` → false); `*/*` → false; `null` → false.
- [ ] **Step 2: Write `tests/markdown.test.ts`:** the home Markdown starts with `# vx`, lists Hemalith then wt-nix with links to their `.md` twins, and includes figures when present and omits them when `gh` is null; `llmsTxt` follows llmstxt.org (an `#` title, a `>` summary, `##` sections of links) and links every twin; the guestbook Markdown escapes Markdown control characters in notes.
- [ ] **Step 3: Run.** Expected: FAIL.
- [ ] **Step 4: Implement.** In `src/worker.ts`, a `.md` path, or a page request where `prefersMarkdown` is true, is rewritten to its `/md/...` route; the response gets `Content-Type: text/markdown; charset=utf-8`, `Vary: Accept` and `x-markdown-tokens`. HTML pages get `Vary: Accept` and `Link: <{path}.md>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby", </sitemap.xml>; rel="sitemap", </.well-known/api-catalog>; rel="api-catalog"`. `robots.txt`: `User-agent: *`, `Content-Signal: search=yes, ai-input=yes, ai-train=no`, `Allow: /`, `Disallow: /admin`, `Sitemap: https://kthread.dev/sitemap.xml`. The sitemap lists `/`, both projects and `/guestbook`. JSON-LD: `Person` (name vx, `url`, `sameAs` the GitHub profile) and `WebSite` on the home page; `SoftwareSourceCode` (`name`, `description`, `codeRepository`, `programmingLanguage`) on project pages.
- [ ] **Step 5: Write `e2e/agents.spec.ts`:** `GET /` with `Accept: text/markdown` returns Markdown with those headers; `/work/hemalith.md` returns Markdown; a browser `Accept` returns HTML with the `Link` header; `/llms.txt`, `/robots.txt` and `/sitemap.xml` return 200 with the expected content types.
- [ ] **Step 6: Run** `pnpm test && pnpm build && pnpm test:e2e`. Expected: PASS.
- [ ] **Step 7: Commit.**

### Task 13: Public API, MCP server and well-known files

**Files:**
- Create: `src/lib/api.ts`, `src/app/api/projects/route.ts`, `src/app/api/projects/[slug]/route.ts`, `src/app/api/guestbook/route.ts`, `public/openapi.json`, `src/mcp.ts`, `public/.well-known/api-catalog`, `public/.well-known/mcp/server-card.json`, `public/.well-known/agent-skills/index.json`, `public/.well-known/agent-skills/read-kthread-dev/SKILL.md`, `public/_headers`, `tests/api.test.ts`, `e2e/mcp.spec.ts`
- Modify: `src/worker.ts` (route `/mcp` to `src/mcp.ts` before OpenNext)

**Interfaces:**
- Consumes: `getProjects`, `getProject`, `readGithubData` (Task 4), `listPublished` (Task 8).
- Produces: `type ApiProject = { slug: string; title: string; description: string; url: string; repo: string; markdown_url: string; figures: RepoFigures | null }`; `projectJson(p: Project, gh: GithubData | null): ApiProject`; `GET /api/projects` → `ApiProject[]`; `GET /api/projects/{slug}` → `ApiProject`, or 404 `{ "error": "not_found" }`; `GET /api/guestbook` → `{ notes: { name: string; website: string | null; body: string; created_at: string }[] }` (published only). All with `Access-Control-Allow-Origin: *` and `Cache-Control: public, max-age=300`.
- Produces: a stateless, read-only MCP server (`createMcpHandler` from `agents/mcp`) named `kthread-dev` with tools `list_projects`, `get_project({ slug })` and `read_guestbook({ limit? })` returning the same JSON.

- [ ] **Step 1: Write `tests/api.test.ts`:** the shape of `projectJson` for Hemalith with and without figures; the guestbook JSON never includes held or deleted notes or a `reason`; `public/openapi.json` parses and declares the three paths; `api-catalog` is a valid RFC 9727 linkset pointing at `/openapi.json`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** `_headers` sets `Content-Type: application/linkset+json` for `/.well-known/api-catalog` and `application/json` for the JSON files. The skill explains in plain steps how an agent reads the site (Markdown twins, the API, MCP). No write tools anywhere.
- [ ] **Step 4: Write `e2e/mcp.spec.ts`:** an MCP `initialize` then `tools/list` over streamable HTTP at `/mcp` lists exactly the three tools; `tools/call list_projects` returns two projects.
- [ ] **Step 5: Run** `pnpm test && pnpm build && pnpm test:e2e`. Expected: PASS.
- [ ] **Step 6: Commit.**

### Task 14: Share image and 404

**Files:**
- Create: `src/app/opengraph-image.tsx`, `src/app/work/[slug]/opengraph-image.tsx`, `src/app/not-found.tsx`, `src/assets/fonts/Geist-Medium.ttf` (from the `geist` package, with its OFL licence), `e2e/meta.spec.ts`
- Modify: `src/app/layout.tsx` (metadata: title template `%s · vx`, default `vx`, description from the home line, canonical, Open Graph)

- [ ] **Step 1: Write `e2e/meta.spec.ts`:** `/opengraph-image` and `/work/hemalith/opengraph-image` return 1200×630 PNGs; an unknown path returns 404 with the site's nav and a link home, and no axe violations.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** in direction C (bg, fg, Geist; the project's title and description; the site image shows `vx` and the home line).
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit.**

### Task 15: Launch and verify

- [ ] **Step 1: Secrets and data.** `wrangler secret put` for `GITHUB_TOKEN`, `TURNSTILE_SECRET`, `REVALIDATE_SECRET` (32 random bytes) and `ADMIN_EMAIL` (vx sets this one). `pnpm wrangler d1 migrations apply website --remote`.
- [ ] **Step 2: Ship.** Open a PR from a branch; check CI and the Workers Builds preview. Merge to `main` when vx says so; Workers Builds deploys.
- [ ] **Step 3: Seed the GitHub data.** Run the cron once and confirm KV holds `github:v1` and the home page shows figures.
- [ ] **Step 4: Verify in production:** `curl -sI https://kthread.dev` (200, every security header, `Link`); `curl -s -H 'Accept: text/markdown' https://kthread.dev` (Markdown); `/llms.txt`, `/robots.txt`, `/sitemap.xml`, `/api/projects`, MCP `tools/list`; `/admin` asks for an Access login and lets only vx in; a clean guestbook note appears and one with a link is held and sends the alert; the view count increases; Web Analytics records the visit; the browser console is clean at 1440×900 and 390×844.
- [ ] **Step 5: Agent Readiness.** Scan `https://isitagentready.com/kthread.dev?profile=content`; fix every failing check that applies to a content site; record the result in `docs/infra.md`.
- [ ] **Step 6: Mail.** `dig MX kthread.dev` still lists iCloud; a test email from outside reaches vx.
- [ ] **Step 7: CodeQL.** Confirm default setup lists `javascript-typescript` as well as `actions`; add it if not.
- [ ] **Step 8: Update `AGENTS.md`** with anything the build changed (commands, file layout) and commit.
