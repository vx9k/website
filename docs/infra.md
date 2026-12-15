# Infrastructure

What the site runs on, set up on 2026-12-15. IDs only: secrets are Worker secrets, and no personal email address belongs in this file.

## Cloudflare

| Thing | Value |
|---|---|
| Account | `6d0397378d2452ecf55eb43a539a93c3` |
| Zone `kthread.dev` (Free plan) | `5dc2bac7f91bf1e15138ee365b339b5e` |
| Worker | `website` (tag `7aa0f3a499114c5f984141438c23a34a`), Custom Domain `kthread.dev` |
| Workers Builds | connected to `vx9k/website` (repo id `1497627562`), `main` deploys, other branches preview |
| KV `GITHUB` (`website-github`) | `d7ac96df1ac448ea8e14f1295336553a` |
| KV `NEXT_INC_CACHE_KV` (`website-cache`) | `6e1cac8912b24474ac5104e911558e34` |
| D1 `DB` (`website`) | `28457425-2550-4e70-9e25-24fe747925ef` |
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
- `ADMIN_EMAIL`: vx's address (alerts and the Access check).

## GitHub (`vx9k/website`)

Public. Secret scanning and push protection on; non-provider patterns and validity checks need paid Secret Protection (not available). Ruleset "Protect main" (id `29572619`) blocks force pushes and deletion. CodeQL default setup (extended suite). Dependabot alerts and security updates on; version updates weekly with a 7-day cooldown.

## Decisions

- **No "blocked by Turnstile" count on /admin.** Turnstile's numbers are only in its dashboard and the GraphQL Analytics API; showing them would mean giving the Worker an API token just for one figure. The admin page shows waiting, published and views in the last 30 days. Turnstile's own figures are under Turnstile in the dashboard.
