# Infrastructure

What the site runs on, set up on 2026-12-15. IDs only: secrets are Worker secrets, and no personal email address belongs in this file.

## Cloudflare

| Thing | Value |
|---|---|
| Account | `6d0397378d2452ecf55eb43a539a93c3` |
| Zone `kthread.dev` (Free plan) | `5dc2bac7f91bf1e15138ee365b339b5e` |
| Worker | `website` (tag `7aa0f3a499114c5f984141438c23a34a`), Custom Domain `kthread.dev` |
| Workers Builds | connected to `vx9k/website` (repo id `1497627562`); `main` runs `pnpm build` then `pnpm opennextjs-cloudflare deploy` (trigger `8a4bdbfd-61ec-4b90-9124-67ddecf2a4f9`); other branches run `pnpm wrangler preview` at `<branch>-website.kptr.workers.dev`, behind Access |
| KV `GITHUB` (`website-github`) | `d7ac96df1ac448ea8e14f1295336553a` |
| KV `NEXT_INC_CACHE_KV` (`website-cache`) | `6e1cac8912b24474ac5104e911558e34` |
| D1 `DB` (`website`) | `28457425-2550-4e70-9e25-24fe747925ef`; migrations 0000 to 0002 applied, 0003 just before the overhaul goes live |
| Previews: KV `website-preview-github`, KV `website-preview-cache`, D1 `website-preview` | `b059a3e4078a4dac8e7d914cb138c8d2`, `90671971f5cf4a1dbe40d6a7bec9c482`, `a32c9471-ca1c-41c7-a845-70779e3064cf` (migrated); empty, so previews never touch the live data |
| Vectorize `VECTORIZE` | `website-passages`, 1024 dimensions, cosine; the Worker fills it after a deploy when the text changed |
| Durable Objects | `Live` (sockets, reactions, the hourly refresh), `DOQueueHandler` (OpenNext) |
| Worker secrets | `GITHUB_TOKEN` (fine-grained, public repos read-only, set by vx), `ADMIN_EMAIL` (vx), `TURNSTILE_SECRET` (from the widget), `REVALIDATE_SECRET` (random, never shown; generated on Cloudflare's side) |
| Turnstile widget "kthread.dev guestbook" (managed; `kthread.dev`, `localhost`) | sitekey `0x4AAAAAAGwvewslgaovQQq9` |
| Image transformations | on for the zone; allowed origins `kthread.dev` |
| Email Routing | on for `mail.kthread.dev` only (Cloudflare MX + SPF there, DKIM selector `cf2024-1`); alert destination verified |
| Access | team domain `kptr.cloudflareaccess.com`; app "kthread.dev admin" on `kthread.dev/admin`, id `bb47a61e-362c-4356-9b03-c36ef88dae3a`, AUD `147f788262872e721b0239dd146fe33ef146e53e87534609e6ad887a1aca9f36`; one-time PIN; one allowed email |
| Web Analytics | site tag `56d589be1521497c9524a59d164519ae`, token `87555d639440432fa517e7dd21ecea63` (public, goes in the page), auto-install off |

R2 is not enabled on the account (it asks for a payment method), so OpenNext's incremental cache uses KV instead.

## Mail records on `kthread.dev` (iCloud, never change)

MX `mx01.mail.icloud.com` and `mx02.mail.icloud.com` (10); SPF `v=spf1 include:icloud.com -all`; DKIM `sig1._domainkey` → iCloud; DMARC `v=DMARC1; p=reject; pct=100; aspf=s; adkim=s;`. Strict alignment means mail from `mail.kthread.dev` passes only if it is signed or sent as exactly `mail.kthread.dev`; check the first alert's headers.

## Worker secrets

Set with `pnpm wrangler secret put <NAME>` or in the dashboard; never committed.

- `GITHUB_TOKEN`: fine-grained, public repositories, no permissions.
- `TURNSTILE_SECRET`: the widget's secret.
- `REVALIDATE_SECRET`: 32 random bytes.
- `ADMIN_EMAIL`: vx's address (alerts, contact messages and the Access check).
- `GITHUB_WEBHOOK_SECRET`: 32 random bytes, the same in each webhook below.

## GitHub (`vx9k/website`)

Public. Secret scanning and push protection on; non-provider patterns and validity checks need paid Secret Protection (not available). Ruleset "Protect main" (id `29572619`) blocks force pushes and deletion. CodeQL default setup (extended suite). Dependabot alerts and security updates on; version updates weekly with a 7-day cooldown.

## Webhooks

GitHub posts JSON to `https://kthread.dev/api/github`, signed with `GITHUB_WEBHOOK_SECRET`: one webhook on the `apexsur` organization and one on each of vx's own repositories with a page (`hemalith`, `wt-nix`). Events: pushes, releases, stars, and repositories. Without them the site still refreshes once a day.

## Before the overhaul goes live

The Vectorize index exists and `website-preview` has migration 0003 (both on 2026-12-29). Questions and the contact form fail without the table, and webhooks are refused without the secret, so these come before the merge:

1. Apply migration 0003 to `website`.
2. Set `GITHUB_WEBHOOK_SECRET`.

After the merge: create the webhooks, then check the figures, search, a question, a contact message and the first live push.

## Decisions

- **No "blocked by Turnstile" count on /admin.** Turnstile's numbers are only in its dashboard and the GraphQL Analytics API; showing them would mean giving the Worker an API token just for one figure. The admin page shows waiting, published and views in the last 30 days. Turnstile's own figures are under Turnstile in the dashboard.
- **Pages fill in after each deploy.** OpenNext gives every build its own page cache, rendered without KV or D1. The first request to a new version revalidates both tags and stores the version's ID in the `GITHUB` namespace under `deploy:revalidated-version`. Until 2026-12-29 only the daily cron did this, so figures and notes were missing for up to a day after a deploy.
- **Search opens with Ctrl+K or ⌘K only.** A shortcut on `/` alone would break WCAG 2.1.4 for people who dictate.
- **The site's text is indexed by the Worker, not the build.** The build would need an API token for that. The Worker has the bindings already; it compares a hash of the passages after each deploy and indexes only when it changed.
- **A push refreshes the figures at most once an hour.** The push itself shows at once over the socket; what waits is rendering about 25 pages again, which costs KV writes.
- **Previews search by words.** A preview with the production index could overwrite it with a branch's text.
