---
name: website
description: Procedures for working on kthread.dev, vx's portfolio, a Rationalist facade under a dark sky, in this repo - building, verifying a change with screenshots and browser checks, updating dependencies, and shipping through a pull request. Use for any change here; for the look itself also load design-system, and for the GitHub numbers load github-data.
---

# Working on kthread.dev

`AGENTS.md` holds the rules (the brief, content, accessibility, security,
code style) and wins over anything here. This skill is the procedures:
what to run, in what order, and what to check. Work in one session; the
site is small enough that subagents only cost context.

## Where things are

- Copy and data: `src/app/content.ts`. Numbers: `src/data/github.json`
  through `src/app/github.ts`. The page (`src/app/page.tsx`), the Markdown
  (`src/app/index.md/route.ts`), the JSON-LD (in `page.tsx`), the metadata
  (`layout.tsx`) and the share image (`opengraph-image.tsx`) all read from
  them, so a new field usually needs all of them updated.
- The scene: `src/components/site/Frame.tsx` (the sky, the steps, the
  ground with the links, and the grain SVG), `Sky.tsx` (the clouds,
  WebGL), `page.tsx` (the block: the open frame with its four doors, and
  the wall with VX), `Sheet.tsx` (dialogs). Inks, layout and the snap:
  `src/app/globals.css`.
- Headers and CSP: `public/_headers`, its script hashes filled in by
  `scripts/csp.mjs` after `next build`. The `/` Worker: `src/worker.ts`.

## Building

`pnpm build` runs `next build` and then `scripts/csp.mjs`. It must pass.

- `csp.mjs` should print a handful of hashes ("4 inline script hashes from
  3 pages" today). If it reports a line over 2,000 characters, look for
  new inline scripts.
- If `next build` stops on a Next.js security advisory, update `next` and
  `eslint-config-next` together (see Dependencies).
- `pnpm exec tsc --noEmit` before a build complains about `LayoutProps`:
  `next build` generates those types. Ignore it, or build first.
- `pnpm lint` is broken until typescript-eslint supports TypeScript 7.

## Verifying a change

1. Build, then serve `out/` the way production does:
   `pnpm wrangler dev --port 8787` (in the background; restart it after
   every build, since it caches `out/`).
2. Run `scripts/check.mjs` from this skill with Playwright. Playwright is
   not a dependency of the site, so install it in the scratchpad and copy
   the script next to it (ESM resolves `playwright` from the script's own
   folder):

   ```sh
   cd <scratchpad> && mkdir -p pw && cd pw && npm init -y >/dev/null
   npm i playwright && npx playwright install chromium
   cp <repo>/.claude/skills/website/scripts/check.mjs .
   node check.mjs http://localhost:8787 <scratchpad>/shot
   ```

   It screenshots every size the brief names (the first screen and the
   whole page), fails if any of them scrolls sideways, opens each dialog
   from its bay and checks focus moves to Close, Esc closes it and focus
   returns to the bay, checks a bay floods limestone on hover, that
   reduced motion leaves no transitions, that a missing path gets a 404,
   and prints
   every console error (CSP and Trusted Types violations show up there).
3. Look at the screenshots, all of them, and send vx the ones that show a
   visible change. `firefox --screenshot` catches the page before its
   fonts settle; use Playwright.
4. `curl localhost:8787/index.md`, and
   `curl -H 'Accept: text/markdown' localhost:8787/` (the Worker), read
   correctly.

## Dependencies

Dependabot opens one PR per npm package (weekly) and per Action
(monthly), and each rewrites `pnpm-lock.yaml`, so merging them one by one
conflicts. Instead, on a branch:

```sh
pnpm outdated
pnpm add next@<v> react@<v> react-dom@<v>          # react and react-dom always match
pnpm add -D eslint-config-next@<v> ...              # eslint-config-next tracks next
pnpm self-update                                    # also bumps packageManager
pnpm build
```

Peer warnings about eslint and TypeScript are the known lint breakage.
Keep wrangler's `compatibility_date` no newer than the `workerd` it ships
(`ls node_modules/.pnpm | grep workerd-linux`). For Actions, check the
latest majors with `gh api repos/<owner>/<action>/releases/latest`.
Open one PR whose body says `Closes #n` for each Dependabot PR it
replaces.

## Shipping

Branch from `main`, commit with a short imperative summary and a body
that explains why, push, and open a PR with `gh pr create`. Workers
Builds builds every branch and posts a preview URL on the PR; `main`
deploys to kthread.dev on merge. Merge only when vx asks. After a merge,
delete the branch locally and on GitHub (`git branch -d`,
`git push origin --delete`, `git fetch --prune`).
