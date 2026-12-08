---
name: design-system
description: The design system of kthread.dev, an Italian Rationalist facade under a dark sky printed in two inks - the inks, the one face (Jost), the scene (sky, block, frame of bays and doors, wall with VX, steps, ground), the grain, the hatching, the dithered clouds shader, the snap and accessibility rules, and how to add or change anything. Use before any visual change to this site, from a colour or a font size to a new door or dialog.
---

# kthread.dev's design system

A white marble block under a dark sky, printed like a black-and-white
photograph: chosen by vx in December 2026, after Terragni's Casa del
Fascio in Como and the marble buildings of the same school, taken for
their architecture alone (mass, a grid of deep openings against blank
wall, a plinth of steps). `AGENTS.md` ("The brief") is the source of
truth; this is how it's built. Talk to vx before moving the direction
itself.

## Never

Greys or any third ink, rounded corners, soft shadows, soft gradients,
a second face, blackletter, serifs, monospace, fascist or other political
symbols and lettering, historical ornament (arches, columns, steles,
Roman numerals), drawn pictures, generated images, a light theme, eased
motion, any animation but the clouds, fake system serials ("SYS-01 //
..."), taglines, the skills on the facade. No project listings,
repository names, location or group name anywhere, metadata and Markdown
included.

## Inks (`:root` in `globals.css`)

| Token | Value | Use | On void |
|---|---|---|---|
| `--void` | `#111110` | sky, ground, bays, doors, dialogs, ink on limestone | |
| `--limestone` | `#dcd7cd` | the block, the steps, all text on void | 13.2:1 |
| `--stamp` | `#b82929` | a 0.5rem square beside the status, never text | 3.1:1 |
| `--hatch` | 45-degree 1px lines, 5px pitch | the lit right wall of an opening, empty language cells | |
| `--member` | `clamp(0.625rem, 1.2vw, 1rem)` | the stone between openings, the dialogs' edge | |
| `--pad` | `clamp(1rem, 3vw, 2.5rem)` | the space each side of the block | |
| `--block` | `min(76rem, 100% - 2 * --pad)` | the block's width; the steps grow from it | |
| `--snap` | `50ms linear` | the only transition | |

Secondary text is limestone too, set smaller; hierarchy is size,
tracking and capitals, never tint. A flooded door redefines `--hatch` in
void ink.

## Face: Jost, and only Jost

Variable 100 to 900 through `next/font` (`--font-face-jost`, fallbacks
Futura and Century Gothic). Weight 500 for everything set in capitals,
400 for copy and totals.

- `.inscription`: VX (and the 404's "404"), cut into the wall,
  `clamp(2.5rem, 1.5rem + 3vw, 4.5rem)`, tracked `0.35em`. The page's `h1`
  and its only VX.
- `.door-title`: capitals tracked `0.1em`, sized
  `min(clamp(0.875rem, 0.55rem + 0.5vw, 1.125rem), 10.5cqi)`, where each
  door is an inline-size container, so "Repositories" keeps to one line
  at every width.
- `.sheet-title` (dialog titles, up to 2.75rem), `.sheet-h3`, `.totals dd`
  (2.75rem, weight 400).
- Plates (`plate` and `label` utilities): capitals at `--plate` (12px),
  tracked `0.16em`: the status, figures, labels, ground links, Close. An
  address on a plate (email, github.com/..., x.com/...) adds `.address`
  and keeps its own lowercase.
- Copy: sentence case at `--copy` (17px), links included.
- The share image reads `src/assets/fonts/jost-500.ttf` (subset to ASCII
  plus U+2019 with `pyftsubset`; Jost's licence reserves no name).

## Structure (the scene, then the ground; never scrolls sideways)

```
  sky (.sky, the clouds, behind everything in .scene)

   +--------------------------------------+-------------------+
   | [  ] [  ] [  ] [  ]   .floors        | V X               |  .wall: VX + status
   | [==] [==] [==] [==]   3 x 4 bays,    | ■ OPEN TO WORK    |  on one top slab,
   | [  ] [  ] [  ] [  ]   a rail each    |---+-----+-----+---|  hairline joints
   |                                      |   |     |     |   |  below it
   | WORK  | REPOSITORIES | SKILLS | CONT |   |     |     |   |
   | PLATE | PLATE        | PLATE  | PLATE|---+-----+-----+---|
   +--------------------------------------+-------------------+
  ==================== .steps: four bands, the last full width ===
  .ground: dev@...  github.com/vx9k  x.com/...  SOURCE FOR THIS SITE
```

- `.scene` is a screen tall at least, with the block at its foot. `.block`
  puts `.frame` and `.wall` side by side (2fr : 1fr) from 64rem; below
  that the wall stacks over the frame and is only as tall as what's cut
  into it.
- `.wall`'s joints are background gradients (5.5rem courses, 11rem
  slabs) under a solid top slab 11rem tall, so no joint runs through VX.
  `.block-small` (the 404) is one slab with no joints.
- `.floors` and `.doors` are 4-column grids with `--member` gaps; the
  doors go 2 by 2 below 40rem. A bay (`.bay`, `aria-hidden`) is void with
  a hatched right wall (`::before`) and a limestone rail (`::after`). A
  door (`.door`, an `<a>` for Work, a `<button>` opening a dialog for the
  rest) is a taller bay with no rail: its title and plate sit at its foot.
- Every grid column is `minmax(0, 1fr)`; a bare `auto` column lets long
  content push past the viewport.
- Dialogs (`Sheet.tsx`): void with a limestone edge (`--member`) on their
  leading side; a drawer from the right from 48rem, a sheet from the
  bottom below it.

## The grain (`Frame.tsx`)

`#grain`: fractal noise cut to hard specks, a fixed SVG over the page
with `mix-blend-mode: difference` at 0.45 opacity, so it shows on both
inks. Inline SVG (the CSP blocks `data:` images). Keep it sparse: text
must still read at 4.5:1 through it. Forced colours hide it.

## The clouds (`Sky.tsx`)

The one client component and the one animation: a WebGL fragment shader
filling `.scene` behind the block (`.sky`, `z-index: -1` in the isolated
scene). Five octaves of value noise, domain-warped and stretched sideways
into weather banks; only the densest cloud catches light, never fully,
and it thins towards the horizon. Ordered-dithered (8×8 Bayer, a `+.04`
floor so faint light never prints a grey screen) into void and limestone.

Kept cheap: drawn at a third of the CSS pixels (`SCALE`) and scaled up
with `image-rendering: pixelated`, at most 20 frames a second
(`FRAME_MS`), only while on screen (IntersectionObserver) and the tab is
visible, a low-power context. Reduced motion gets one still frame; forced
colours hide it. Keep its inks in step with `--void` and `--limestone`.
To tune the look, render variants to a scratch page with Playwright
before changing the component.

## Interaction

- Hover and focus flood a door or Close with limestone, void ink, in
  `--snap`. A flooded door's focus outline is inset, in void. Nothing
  else moves; reduced motion removes every transition.
- Targets at least 24px; ground links have `min-height: 1.5rem`.

## Adding something

1. Ask whether it can be left out. The ground floor is four doors; a
   fifth changes the frame's grid at every width.
2. Build it from what's here: the block, a bay, a door, a plate, a
   dialog. No new colour, ever; a new token only for a value used twice.
3. Copy goes in `content.ts`, figures come from `github.json`.
4. Check with the website skill's `check.mjs` at every size, and look at
   the full-page screenshots.
