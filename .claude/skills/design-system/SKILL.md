---
name: design-system
description: The design system of kthread.dev, a monumental concrete facade printed in two inks - the inks, the two faces, the lintel, monolith, colonnade of bays and plinth, the print effects (toner grit, photocopy filter, hatching), the snap and accessibility rules, and how to add or change anything. Use before any visual change to this site, from a colour or a font size to a new bay or dialog.
---

# kthread.dev's design system

A monumental poured-concrete facade, printed like a photocopied tape
cover: chosen by vx in December 2026, after Raster, Fondazione Prada and
the copied covers of kellersynth and industrial black metal. `AGENTS.md`
("The brief") is the source of truth; this is how it's built. Talk to vx
before moving the direction itself.

## Never

Greys or any third ink, rounded corners, soft shadows, soft gradients,
serif faces, monospace, Pirata One setting a capital V (it reads as U), historical motifs (arches,
columns, steles, Roman numerals), occult or genre imagery, drawn
pictures, generated images, a light theme, eased motion, any animation but the copier pass, fake
system serials ("SYS-01 // ..."), taglines. No project listings,
repository names, location or group name anywhere, metadata and Markdown
included.

## Inks (`:root` in `globals.css`)

| Token | Value | Use | On void |
|---|---|---|---|
| `--void` | `#111110` | page ground, bays, dialogs, ink on limestone | |
| `--limestone` | `#dcd7cd` | all text on void; the lintel, piers, plinth | 13.2:1 |
| `--stamp` | `#b82929` | a 0.625rem square, never text | 3.1:1 |
| `--hatch` | 45-degree 1px lines, 5px pitch | the lit walls of a recess, empty language cells | |
| `--pier` | `1.25rem` | gaps between bays, the dialogs' edge | |
| `--pad` | `clamp(1rem, 3vw, 2.5rem)` | horizontal padding of the bars and monolith | |
| `--snap` | `50ms linear` | the only transition | |

Secondary text is limestone too, set smaller; hierarchy is size, weight
and capitals, never tint. A flooded bay redefines `--hatch` in void ink.

## Faces

Two, and only two.

- **Pirata One** (`--font-display`), one weight: the skills
  (`.showcase`), bay titles (vertical, bottom to top), dialog titles,
  totals, the 404's line. Sentence case, never capitals in a run;
  `line-height: 0.95` for its descenders. Through `.xerox`. Its V reads
  as U: never give it "VX" or a capital V.
- Pirata One has four sizes and no others: `--display-xl` (the skills
  filling the monolith, 144px on wide screens, 56px on phones),
  `--display-l` (72px on desktop, 48px on phones), `--display-m` (totals, 48px) and
  `--display-s` (headings inside a dialog, 36px).
- **Grenze** (`--font-sans`, and `--font-mark` for VX), variable 100 to
  900, a roman with blackletter cuts. "VX" at 900 on the lintel
  (2.5rem): the one mark on the page. The home page's monolith has no
  VX, only the skills; its `h1` is "vx", visually hidden. `.monolith-name`
  is left for the 404's big "404". Plates (`plate`
  utility): capitals, `--plate` (14px), `0.12em` tracking: the lintel's
  status, serials, figures, labels, plinth links, Close. Copy: sentence
  case, `--copy` (17px), links included. Grenze runs small for its size,
  hence 14 and 17. Figures are lining everywhere (its default is
  old-style). An address on a plate (email, github.com/..., x.com/...)
  adds `.address` and keeps its own lowercase.
- The share image reads `src/assets/fonts/`: `grenze-900.ttf` (subset to
  ASCII plus U+2019 with `pyftsubset`) and `pirata-one.ttf`, unmodified,
  because its licence reserves the name Pirata and a subset counts as a
  modified version.

## Structure (top to bottom; the page scrolls, never sideways)

```
+--------------------------------------------------------------+
| VX                                          ■ OPEN TO WORK   |  .lintel (limestone)
+--------------------------------------------------------------+
|                                                              |
|  C / x86 Assembly / Python /                                 |  .monolith (void,
|  JavaScript / TypeScript / HTML / CSS /                      |   ~a screen tall)
|  Next.js / Node.js / nftables / nginx                        |
+--------------------------------------------------------------+
|  ■ 01    | ■ 02     | ■ 03    | ■ 04    |                    |  .colonnade (limestone
|  W       | R        | S       | C       |  titles run up     |   piers) > .bays: 4 cols
|  O       | E ...    | ...     | ...     |                    |   from 64rem, 2 from 40,
|  line    | line     | line    | line    |                    |   1 on phones
|  PLATE   | PLATE    | PLATE   | PLATE   |                    |
+--------------------------------------------------------------+
| dev@...   GITHUB.COM/VX9K   X.COM/...   SOURCE FOR THIS SITE |  .plinth (limestone)
+--------------------------------------------------------------+
```

- Every grid column is `minmax(0, 1fr)` or `auto` beside one; a bare
  `auto` column lets long content push past the viewport.
- A bay (`.bay`, an `<a>` for Work, a `<button>` opening a dialog for the
  rest) is void with its right wall and floor hatched (`::before`,
  `::after`): light from the upper left. Rows: serial plate, title, foot
  (a 1px rule, the spec line, the plate of figures). `.bay-spec` holds
  two lines and its plate two lines, so the feet and titles line up across
  a row whichever wraps.
- Dialogs (`Sheet.tsx`): void with a limestone pier on their leading edge;
  a drawer from the right from 48rem, a sheet from the bottom below it.

## The print (`Frame.tsx`)

- `#grit`: fractal noise cut to hard specks, a fixed SVG over the page
  with `mix-blend-mode: difference` at 0.55 opacity. Keep it sparse:
  text must still read at 4.5:1 through it.
- `#xerox`: noise displaces the glyph edges (scale 3.5), then alpha is cut
  back to one ink. Use it on display type only; it eats small text.
- Both are inline SVG (the CSP blocks `data:` images). Forced colours hide
  them.

## The copier pass (`Copier.tsx`)

The one client component and the one animation: a WebGL fragment shader
behind the monolith (`.copier`, `z-index: -1` in an isolated
`.monolith`). A light bar sweeps down every 14 seconds, leaving streaks
and grit; everything is ordered-dithered (8×8 Bayer) into void and
limestone at half resolution with `image-rendering: pixelated`. The
dither threshold has a floor (`+.03`) so the glow's tail never prints a
grey screen of dots. It runs only while on screen and the tab is
visible, draws one still frame under reduced motion, and is hidden in
forced colours. Keep its inks in step with `--void` and `--limestone`.

## Interaction

- Hover and focus flood a bay or Close with limestone, void ink, in
  `--snap`. A flooded bay's focus outline is inset, in void. Nothing else
  moves; reduced motion removes every transition.
- Targets at least 24px; plinth links have `min-height: 1.5rem`.

## Adding something

1. Ask whether it can be left out. The facade is four doors; a fifth bay
   changes the colonnade's grid at every width.
2. Build it from what's here: a limestone bar, a void slab, a bay, a
   plate, a dialog. No new colour, ever; a new token only for a value
   used twice.
3. Copy goes in `content.ts`, figures come from `github.json`.
4. Check with the website skill's `check.mjs` at every size, and look at
   the full-page screenshots.
