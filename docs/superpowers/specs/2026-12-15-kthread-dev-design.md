# kthread.dev — design

> **Replaced in part on 2026-12-29** by `2026-12-29-harpia-overhaul-design.md`: the look, the list of projects, the pages and the privacy rule. What it says about hosting, moderation, security and the agent-facing site still holds.

Date: 2026-12-15. Status: approved by vx on 2026-12-15. Alerts go to vx's address, kept in the ADMIN_EMAIL Worker secret, never in the repo.

## Intent

kthread.dev is vx's personal site. It starts over from an empty repository (the previous site's history is archived outside it). The new one is minimal and dark, shows vx's own public work with screenshots, and uses Cloudflare's free platform for the parts that move: GitHub figures refreshed daily, a view counter, and a guestbook with automatic moderation.

Visitors should be able to see what vx builds in a few seconds, open a project for its screenshots and write-up, and leave a note.

## Goals

- A home page, a page per project, a guestbook and a private admin page, in direction C ("dark cinematic") as mocked up on 2026-12-15.
- Only vx's own public work. At launch: Hemalith (lead) and wt-nix. Configs (`nix`, `dots`, `nvim`) appear only as a quiet "Also public" line. Below them, the repos in the `apexsur` organization with commits by vx, each with vx's share of the commits (added 2026-12-15 at vx's request).
- GitHub figures (stars, language, last push, commits) refreshed daily by the Worker itself, with no commits to the repo.
- Project screenshots and banners served resized by Cloudflare.
- A view counter and a guestbook, moderated automatically, with flagged notes held for vx.
- Everything on Cloudflare's free plans.

## Non-goals

- No contact form (may come later; the mail subdomain would make it cheap).
- No blog, no CMS, no comments on projects, no accounts for visitors.
- No AI chat or "ask about me".
- No theme switch: dark only.

## Anti-goals

- **Costing money.** Nothing may need Workers Paid or any paid add-on. If a free limit is hit, the feature degrades (for example the counter stops counting for the day); nothing bills.
- **Breaking vx's mail.** The iCloud MX, SPF and DKIM records on `kthread.dev` are never touched.
- **Listing other people's work.** No client sites (acuarelacreaciones) and nothing vx doesn't own.
- **Tracking visitors.** No cookies on public pages, no stored IP addresses, nothing on the visitor's device. Cloudflare Web Analytics is the only analytics.
- **Unseen bad content on the page.** A note the moderation doubts never appears until vx approves it.
- **Looking like a template.** No component library; the look comes from type, spacing, banners and restraint.

## Constraints

- **Workers Free:** 100,000 requests a day and 10 ms CPU per request. Pages must be pre-rendered or served from the incremental cache; only the counter, the guestbook post and the admin run code per request. Static assets don't count.
- **KV Free:** 1,000 writes a day, so KV holds the daily GitHub data and OpenNext's page cache (written only when a page renders again), never per-visit data.
- **D1 Free:** 5M rows read and 100k written a day. The counter and the guestbook live here.
- **Workers AI Free:** 10,000 neurons a day, used only for guestbook moderation.
- **Image transformations Free:** 5,000 unique transformations a month.
- **Email:** the Worker may send only to verified destination addresses (free), from a domain with Email Routing, which is `mail.kthread.dev`.
- **Existing setup:** the Worker is named `website`, serves `kthread.dev` as a Custom Domain, and Workers Builds deploys `main` with `pnpm build` then `pnpm wrangler deploy` (to become `pnpm opennextjs-cloudflare deploy` at launch, so the remote page cache is filled), with previews on other branches. Web Analytics is already set to inject itself on `kthread.dev`.

## Approaches considered

**Hosting.** (1) Static export with a small Worker in front, as the previous site did: free and simple, but no server-side features. (2) Full Next.js on Workers through `@opennextjs/cloudflare`: server rendering, route handlers and Cloudflare bindings. (3) Astro: lighter for a static site, but not what vx wants to work in. **vx picked (2).**

**UI layer.** (1) Tailwind v4 and native HTML. (2) Tailwind with shadcn/ui. (3) Tailwind with Base UI primitives. (4) Tailwind with the Motion library. **vx picked (1):** the smallest pages, a look of its own, and native `<dialog>`, `popover` and `<details>` cover the few widgets.

**Moderation.** (1) Automatic, with doubtful notes held for review. (2) Fully automatic, flagged notes rejected. (3) Automatic pre-sorting, but every note approved by hand. **vx picked (1).**

**Look.** (A) Index: light, monospace list. (B) Swiss: white, big grotesk, red accent. (C) Dark cinematic. **vx picked C.**

## The design

### Look (direction C)

- Near-black background (`#0b0b0c`) with a faint green-grey glow at the top left; text in warm off-white (`#e9e7e2`); secondary text in muted grey (`#8b8a86`), tertiary in a darker grey (`#5f5e5a`). Hairline borders in `#232326`. Check every text colour at WCAG AA 4.5:1 against the background; adjust the greys if they fall short.
- One sans-serif face throughout: Geist, self-hosted through `next/font` (builder's call); large headings tracked slightly tight.
- Banners sit in framed cards and fade into the background at the bottom. On hover they lift slightly and brighten; no motion under `prefers-reduced-motion`.
- Accessible to WCAG 2.2 AA: landmarks, one `h1` per page, visible focus, targets of at least 24 px, real `alt` text on screenshots.

### Pages

1. **Home `/`.** Navigation (vx · Work · Guestbook · GitHub ↗). A one- or two-line heading in vx's words (slot until vx supplies it). Hemalith as a large banner card, wt-nix as a shorter one, each with its GitHub description and figures. Under them, "Also public: nix · dots · nvim" (links to GitHub) and the year's commit count. Footer: the view count and a link to the guestbook.
2. **Project `/work/[slug]`.** The banner as the page header with the title, tags (language, stars, last update), vx's write-up, links (source, latest release) and activity (commits, last push) from KV, then a strip of screenshots that open full size in a `<dialog>`.
3. **Guestbook `/guestbook`.** A form (name, optional website, note of at most 280 characters, Turnstile, Sign), then the published notes, newest first, with relative dates. After signing, the visitor sees either their note in the list or "Thanks. Your note is waiting for a quick look and will appear soon."
4. **Admin `/admin`.** Behind Cloudflare Access (only vx's email gets in). Counts (waiting, published, blocked by Turnstile, views in the last 30 days), the queue of flagged notes, unmasked, with the reason, and Approve or Delete on each. Published notes can be deleted from here too.

### Content

- Each project is a Markdown file with front matter (title, slug, GitHub repo, order, banner, screenshots, alt text) plus its images, in the repo. Adding a project is a commit. The repo name in the front matter links the page to its GitHub figures in KV.
- Descriptions start from the GitHub description; the write-up is vx's to write (slot until then).
- Images live in the repo (`public/`) and are served through `next/image` with a custom loader that uses Cloudflare image transformations (`/cdn-cgi/image/...`). Image transformations must be turned on for the zone.

### GitHub data (KV)

- A Cron Trigger on the same Worker runs daily at 06:00 UTC. It reads, for the repos the projects name plus the "Also public" ones: stars, primary language, last push, latest release, and vx's commit count; plus vx's contributions this year (GraphQL). It writes one JSON value to KV.
- Pages read that value when they render; after a successful write the cron revalidates the pages' cache tag, so the site shows the new figures without a redeploy.
- The GitHub API is called with a fine-grained token that can only read public data, stored as a Worker secret. vx creates the token (see Setup).
- If the fetch fails, the old value stays and the error goes to the Worker's logs.

### Page cache

- `@opennextjs/cloudflare` with its incremental cache in KV (R2 can't be enabled without a payment method on file) and its tag cache in D1, so pages render once and are served from cache until a tag is revalidated (by the cron, or by a guestbook change). Revalidation goes through OpenNext's Durable Object queue (free on SQLite Durable Objects).

### View counter (D1)

- A `views` table keyed by path and day. Pages are cached, so each page sends one small `POST /api/views` after it loads; the handler increments the row. Counts every page load, ignoring obvious bots by user agent; no dedup, since dedup would need to identify visitors. The footer shows the all-time total for the site.
- If the D1 daily write limit is reached, the counter stops counting for the day and the page still works.

### Guestbook and moderation (D1, Turnstile, Workers AI, email)

- A `notes` table: id, name, website, body, created_at, status (`published`, `held`, `deleted`), reason. No IP address or other visitor data is stored. (The "Delete and block IP" button in the mockup is dropped for that reason; Turnstile handles bots.)
- On submit (a server action or route handler): check Turnstile; validate lengths; mask profanity with a word list (the masked text is what gets stored and shown); then send the original text to Llama Guard on Workers AI. Also hold any note containing links in the body. Safe → `published`, revalidate the guestbook. Flagged → `held` with the category as the reason.
- When a note is held, the Worker emails vx from `queue@mail.kthread.dev` (or similar) to vx's iCloud address on `kthread.dev`, with the note and a link to `/admin`. At most one email per hour, so a spam burst doesn't flood the inbox.
- If Workers AI's daily allowance is used up, notes are held rather than published.
- Simple rate limit per Turnstile session; notes over 280 characters are refused.

### Email

- Email Routing is enabled on `mail.kthread.dev` only. Cloudflare adds that subdomain's MX, SPF and DKIM records. `kthread.dev`'s iCloud records are not touched.
- vx's iCloud address is added as a verified destination; vx clicks the link in the verification email once.

### For agents (added 2026-12-15 at vx's request: "as AI-friendly as possible")

Cloudflare's own Markdown for Agents needs a Pro zone, so the site does the same work itself, aiming to pass every check of Cloudflare's Agent Readiness score (isitagentready.com, `content` profile) that applies to a content site:

- **Markdown negotiation.** Every page has a Markdown twin. A request with `Accept: text/markdown` (preferred over HTML) gets it with `Content-Type: text/markdown; charset=utf-8` and `Vary: Accept`; the twin is also served at the page's path plus `.md` (`/index.md`, `/work/hemalith.md`, `/guestbook.md`). The twins are built from the same content and KV data as the pages, so they can't drift.
- **`/llms.txt`** (llmstxt.org): the site in a few lines with links to every Markdown twin; **`/llms-full.txt`**: all twins in one file.
- **`/robots.txt`** with Content Signals (`search=yes, ai-input=yes, ai-train=no`, carried over from vx's choice on the previous site) and the sitemap's address. **`/sitemap.xml`** listing every page.
- **`Link` headers** on HTML pages: the Markdown twin (`rel="alternate"; type="text/markdown"`), `/llms.txt`, the sitemap, the API catalog.
- **Structured data:** JSON-LD on each page (`Person` and `WebSite` on the home page, `SoftwareSourceCode` on each project page).
- **A read-only public API and MCP server**, for agents that want data rather than pages: `GET /api/projects`, `GET /api/projects/{slug}` and `GET /api/guestbook` (published notes only) as JSON, described by an OpenAPI document; `/.well-known/api-catalog` (RFC 9727) pointing at it; a read-only MCP server at `/mcp` with the same three things as tools, and its server card under `/.well-known/`. Signing the guestbook stays a human, Turnstile-checked action; no agent write path.
- **Agent Skills index** at `/.well-known/agent-skills/index.json` describing how to read the site.
- Not applicable, so left out: OAuth discovery (nothing to log in to publicly), Web Bot Auth (the site sends no requests to other sites), commerce protocols (not scored).
- Verified at launch by running the Agent Readiness scan and fixing what fails.

### Security and privacy

- Security headers on every response: a CSP without `unsafe-inline` for scripts, done in a way that keeps pages cacheable (per-request nonces would force every page to render dynamically and break the CPU budget, so prefer hashes or `strict-dynamic`; builder's call), HSTS, `nosniff`, `X-Frame-Options: DENY`, a strict Referrer-Policy and Permissions-Policy. The CSP must allow Turnstile and Web Analytics.
- Only the guestbook form sets anything on the visitor's side (Turnstile's own check); no cookies of the site's own on public pages.
- Guestbook text is rendered as text, never as HTML; the website field accepts only `https://` URLs and is linked with `rel="nofollow ugc noopener"`.

### Cloudflare resources

| Resource | Purpose |
|---|---|
| Worker `website` (existing) | The site, the cron, the API routes |
| KV namespace `GITHUB` | GitHub data |
| D1 database | Views, notes, OpenNext's tag cache |
| KV namespace `website-cache` | OpenNext's incremental cache |
| Durable Object (SQLite) | OpenNext's revalidation queue |
| Workers AI binding | Llama Guard moderation |
| Turnstile widget | Guestbook form |
| Email Routing on `mail.kthread.dev`, `send_email` binding | Queue alerts to vx |
| Access application on `kthread.dev/admin` | Admin login |
| Image transformations on the zone | Screenshot resizing |
| Web Analytics (existing) | Analytics |

## Setup only vx can do

1. Create a fine-grained GitHub token with read-only access to public repositories, and hand it over to be stored as a Worker secret.
2. Click the verification link Cloudflare emails to the iCloud address.
3. Write the home page's line and each project's write-up, and supply banners and screenshots (until then, slots and placeholders).

## Left to the builder

- Exact type scale, spacing and the banner treatment, within direction C.
- The Next.js and OpenNext versions and their configuration, read from the installed docs.
- The profanity word list and the Llama Guard prompt.
- Table schemas beyond the fields named here, and the migrations.
- Project files and agent instructions for the new repo (AGENTS.md, skills) once the site exists.
- How the share image (Open Graph) is drawn.
