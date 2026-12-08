---
name: github-data
description: How kthread.dev gets its GitHub numbers - scripts/github.mjs, the daily workflow, src/data/github.json and what the page shows from it. Use when the totals, languages or contribution telemetry look wrong, when the data needs refreshing by hand, or when changing what is collected or shown.
---

# The GitHub data

The site never calls GitHub at runtime. A script writes
`src/data/github.json`, a daily workflow commits it, and the push
redeploys the static site. The CSP never changes for it.

## The pipeline

1. `scripts/github.mjs` (Node's standard library only) reads, for user
   `vx9k` and org `poopware-laboratories`:
   - every public non-fork repo vx owns, and every public org repo vx has
     commits in (forks count only commits ahead of upstream), with stars,
     vx's commits, language, last push and latest release;
   - the languages across them by bytes, top 8 (`LANG_COUNT`);
   - vx's contribution calendar for the past year, through GraphQL. That
     needs a token; without one the previous calendar is kept.
   `EXCLUDE` keeps out the profile repo, the org's `.github`, and vx's
   configs (`dots`, `nvim`): vx doesn't want those shown.
   `generated` only changes when the data does, so a run with nothing new
   writes nothing.
2. `.github/workflows/github-data.yml` runs it daily at 06:41 UTC (also
   on demand, and when the script or workflow changes on `main`) and
   commits `src/data/github.json` to `main` as "Refresh GitHub data" when
   it changed. It uses only the workflow's `GITHUB_TOKEN`; if `main` is
   ever protected, the workflow needs another way to push.
3. Workers Builds rebuilds and deploys on that push.

## What the page shows

Through `src/app/github.ts` (types, `day()` for "7 Dec 2026", `plural()`):

- the work slab: total commits, the number of public repositories, the
  top five languages as tags (`page.tsx`);
- the telemetry: the calendar's weeks as cells (levels 0 to 4), the total
  and the end date (`Telemetry.tsx`);
- the Repositories dialog: commits, repositories and contributions, and
  every language by bytes;
- the Markdown (`index.md/route.ts`): the same totals and languages.

By vx's choice no repository name, description or per-repo number is
shown anywhere, though the file still holds them: they keep the totals
checkable against the profile README (github.com/vx9k/vx9k).

## Refreshing by hand

Never edit `github.json` by hand. Run:

```sh
GITHUB_TOKEN=$(gh auth token) node scripts/github.mjs
```

then `pnpm build` and check the numbers on the page. Commit it with the
same "Refresh GitHub data" message only if it belongs in the change;
otherwise leave it to the workflow.

## Changing what's collected

Edit `scripts/github.mjs` and the types in `src/app/github.ts` together,
run the script once to regenerate the file, and keep the rule above: a
new figure is shown only if vx wants it, and stays a total unless vx
says otherwise.
