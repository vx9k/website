# kthread.dev in Harpia

Approved by vx in the question rounds of 2026-12-29. It replaces the look and widens the scope of
`2026-12-15-kthread-dev-design.md`; what that spec says about hosting, security, moderation and the
agent-facing site still holds unless this one changes it.

## What it's for

Employers, clients and developers should see within a minute what vx builds, how much of it is
vx's, and how to get in touch. vx is open to jobs and contracts, and the site says so.

## Look

[Harpia](https://github.com/apexsur/harpia), apex.sur's design language: steel under one light from
the upper left, grey so that the pictures have the colour.

- `vendor/harpia/` holds a pinned, unchanged copy of `harpia.css`, `tokens.json` and the licence.
  `scripts/harpia.mjs` turns it into `src/generated/harpia.css`, adding only a rule that applies the
  light colours when the system asks for them. No colour is written anywhere else.
- Raised can be pressed, sunken takes input, bright is on, flat does nothing. Glass lies only on
  pictures. Red is for deleting and errors.
- Dark and light follow the system. A switch overrides it and is kept in `localStorage` under
  `theme`; choosing "system" removes the entry. It is the only thing the site keeps on a device.
- Inter, served from the site. Distances in multiples of 4; cards 10 apart. Less round than Harpia,
  as vx asked on seeing it: no pills, cards 16, buttons and fields 10.
- Each project has a picture rendered from an abstract scene about what the project does, in a night
  and a day version. The renderer is in `art/`.
- Motion: a project's picture moves from its card into its page. The home page's strands are drawn
  live, with WebGPU or WebGL 2: they sway, give way to the pointer, and carry a push or an arrival as
  light. A button pauses them. Reduced motion turns the first off and starts the second paused.

## Pages

Every page exists in English and, under `/es`, in Spanish, with its own Markdown twin, share image
and sitemap entry. The two versions link to each other with `hreflang`.

| Path | What's there |
|---|---|
| `/` | The kthread picture, "I build stuff", who vx is, the six projects, a strip of activity, the rest of vx's public work, availability |
| `/work/{slug}` | Hemalith, Arara, Tero, surOS, Hornero, wt-nix: what it is, how it works, vx's share of the commits, languages, releases |
| `/activity` | A year of contributions, languages by size of code, releases in order, and pushes as they happen |
| `/guestbook` | As before, with three reactions |
| `/contact` | Job or contract, name, email, message |
| `/search` | Search the site or ask it a question; also opens as a dialog from any page, with Ctrl+K or ⌘K |
| `/admin` | As before, in English only |

Project text is written from each repository's README. The surOS page says that the kernel isn't
written yet; the pages of early projects say they are early.

## Features

All of them stay within the free plans and fail quietly: the page stays, the feature pauses.

**Live updates.** GitHub calls `/api/github` for vx's repositories and for apex.sur. The Worker
checks the signature and passes the event to the `Live` Durable Object, which shows it at once to
everyone connected and sets an alarm. The alarm refreshes the stored figures and re-renders the
pages, at most once an hour however many pushes arrive, because each refresh costs stored pages and
KV allows 1,000 writes a day. The daily cron stays as the safety net.

**Presence.** The same object holds one hibernating WebSocket per open page and tells each how many
there are. It is a number: no names, no places, nothing kept.

**Reactions.** Heart, smile and bolt on guestbook notes, sent over that socket and counted in the
object. A connection counts once per note and reaction.

**Search.** The projects' text is cut into passages at build time. A query is matched by words in
the Worker and by meaning in Vectorize (`bge-m3`, which spans both languages); without Vectorize
the words still work. Guestbook notes are never indexed.

**Ask.** The best passages and the question go to a small open model on Workers AI. The answer
streams in as plain text with links to the passages it used, says so when they don't hold the
answer, and speaks about vx, never as vx. Turnstile guards each question. Questions aren't stored.
At most 200 a day are answered, which leaves the guestbook's moderation at least 3,000 neurons.

**Contact.** Turnstile, validation, then an email to `ADMIN_EMAIL` with the visitor as `Reply-To`.
Nothing is stored except how many were sent today; after 40 the form says to come back tomorrow.

## Agents

The twins, `llms.txt`, `sitemap.xml`, OpenAPI, the MCP server and JSON-LD cover the new pages and
both languages. The API and the MCP server gain `activity` and `search`. Everything stays
read-only; contacting vx and asking the model are for people.

## Licence

The site moves from BSD-3-Clause to AGPL-3.0-or-later, as Harpia is. The footer links the source.

## Needs vx

- ~~Approve the Spanish text before launch.~~ Approved on 2026-12-29.
- Allow an organization webhook on apex.sur.
- Approve the merge, which deploys.
