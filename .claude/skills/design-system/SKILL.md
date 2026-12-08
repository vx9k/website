---
name: design-system
description: The brutalist design system of kthread.dev - tokens, type roles, the rail and slab components, motion and accessibility rules, and how to add or change anything on the one screen without breaking it. Use before any visual change to this site, from a colour or a font size to a new slab or dialog.
---

# kthread.dev's design system

Industrial brutalist, chosen by vx in December 2026 after Raster and
Fondazione Prada. `AGENTS.md` ("The brief") is the source of truth; this
is how it's built. Talk to vx before moving the direction itself.

## Never

Rounded corners, shadows, gradients, textures (stone, paper, grain),
serif faces, historical motifs (arches, columns, Roman numerals), drawn
pictures, generated images, light theme, eased or bouncy motion, index
numbers on things that aren't a sequence, the poster design's leftovers
(paint, needle, lamp bar, stacked year). No project listings, repository
names, location or group name anywhere, including metadata and Markdown.

## Tokens (`src/app/globals.css`, `:root`)

| Token | Value | Use | Contrast |
|---|---|---|---|
| `--canvas` | `#080808` | page ground | |
| `--slab` | `#121212` | the line and telemetry slabs, dialogs | |
| `--slab-2` | `#1a1a1a` | spare second slab tone | |
| `--ink` | `#ececec` | all text, inverted grounds | 16.9 / 15.9 / 14.7 |
| `--ash` | `#8a8a8a` | metadata, secondary text | 5.8 / 5.4 / 5.0 |
| `--seam` | `#262626` | every border (set on `*`) and telemetry level 0 | |
| `--signal` | `#d92b2b` | the status mark only, never text | 4.1 on canvas |
| `--snap` | `60ms linear` | every state change | |
| `--pad` | `clamp(1rem, 2.8vw, 2.5rem)` | horizontal padding of slabs and bars | |
| `--rail` | `17.5rem` | rail width from 64rem | |

Ratios are against canvas / slab / slab-2. Anything new must reach 4.5:1
for text (3:1 at 24px bold and up) against its actual ground; inverted
rows put `--canvas` text on `--ink`. Telemetry levels 1 to 3 are literal
greys in `.c1`-`.c3`; they're decorative (`aria-hidden`). Tailwind gets
`text-ash` from `@theme`; prefer the classes in `globals.css` to raw
utility colours.

## Type

Two faces from `next/font` in `layout.tsx`, nothing else.

- **Inter** (`--font-sans`). Display: 900, capitals, `letter-spacing:
  -0.045em`, `line-height: 0.88` (the beam, `.work-title`, `.sheet-title`,
  `.sheet-h3`, `.totals dd`, the wordmark). Reading: 400 to 500, sentence
  case (the line, dialog text).
- **JetBrains Mono** (`--font-mono`): metadata only, through the `meta`
  and `label` utilities or the same four properties: 0.6875 to 0.75rem,
  capitals, `0.08em` tracking, tabular figures. Rail rows, tags, counts,
  captions, dialog subtitles, `.key`.
- Copy is written in sentence case in `content.ts`; CSS sets the capitals.
- The share image can't use `next/font`: it reads
  `src/assets/fonts/inter-900.ttf`, subset to ASCII with `pyftsubset`. A
  new character in `intro` that falls outside ASCII (other than `’`) needs
  the subset redone from Inter's TTF.

## Structure

```
>= 64rem                                  < 64rem
+--------+--------------------------+    +---------------------------+
| VX     |                          |    | VX            ■ OPEN ...  |  .brand
| ■ OPEN |        (beam-slab:       |    | REPOS | SKILLS | CONTACT  |  .rail-nav
| REPOS  |       takes what's left) |    |  (beam-slab)              |
| SKILLS | VX                       |    | VX                        |
| CONTACT| SOFTWARE ENGINEER        |    | SOFTWARE ENGINEER         |
|        |--------------------------|    |---------------------------|
|        | lede-slab                |    | lede-slab                 |
|--------|--------------------------|    | work-slab                 |
| MOTION | work-slab -> GitHub      |    | telemetry                 |
| links  | telemetry                |    | MOTION  links             |  .rail-foot
+--------+--------------------------+    +---------------------------+
```

- `.frame` is a grid: areas `head` / `main` / `foot` stacked, and from
  64rem `head main` / `foot main` with the rail's seam on `.rail-head`
  and `.rail-foot`. Every grid column is `minmax(0, 1fr)`: an `auto`
  column grows to its widest content and pushes text off a phone.
- `.slabs` rows: `minmax(0, 1fr) auto auto auto`. The beam takes what's
  left; its sizes use `min(vw, dvh)` so short screens shrink it before
  anything overflows. Phones scale the name by 26vw, wide screens by 13vw
  (the rail takes width).
- Slabs alternate canvas and `--slab`, each with a top seam. No cards, no
  gaps between slabs: seams are the structure.
- Dialogs (`Sheet.tsx`): a `--slab` drawer from the right from 48rem, a
  sheet from the bottom below, sticky head with `.sheet-title` and a
  `.key` Close.

## Interaction

- Clickable rows and slabs (`.rail-row`, `.work-link`, `.key`) invert on
  `:hover` and `:focus-visible`: `--ink` ground, `--canvas` text, over
  `var(--snap)`. Inside an inverted element, ash text and tag borders turn
  `--canvas` too.
- Focus: `2px solid var(--ink)`, offset 2px; on inverting elements,
  `outline-offset: -4px` in `--canvas`. Outlines take no space, so focus
  never shifts layout.
- Motion lives at the end of `globals.css`: only `.blink` animates; the
  rest are transitions. Anything that moves is stopped by the rules keyed
  on `#motion:checked` and, without scripts, `prefers-reduced-motion`.
  Animate only `transform`, `translate`, `opacity`, or colours over
  `--snap`.
- Forced colours: seams become `CanvasText`, inversions `Highlight`;
  `.status-mark`, `.cells` and `.lang-bar` keep their colours with
  `forced-color-adjust: none`. Add new inverting elements to that list.

## Adding something

1. Ask whether it can be left out; the page is one screen and nearly
   full. If it stays, write its copy in `content.ts`, plain and checkable
   (`AGENTS.md`, content rules).
2. Build it from the existing parts: a slab (top seam, `--pad`, canvas or
   `--slab`), a `meta` line, an inverting row or a dialog. New tokens only
   with vx's say-so.
3. Check 375x667 first, then the rest, with the `website` skill's
   `check.mjs`. If the page scrolls, something has to give: shrink the
   beam's `dvh` term or drop the addition, never the one-screen rule.
4. Update the Markdown route, JSON-LD and share image if the content
   changed, and the brief in `AGENTS.md` if the design did.
