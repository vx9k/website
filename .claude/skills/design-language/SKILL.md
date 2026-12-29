---
name: design-language
description: The look of kthread.dev in Harpia, apex.sur's design language - surfaces, colour tokens, type, space, pictures, charts, forms, motion, copy in English and Spanish, and accessibility, plus how to add a page, component, colour, project or picture. Use for any visual, layout, styling or copy change to the site.
---

# kthread.dev in Harpia

[Harpia](https://github.com/apexsur/harpia) is apex.sur's design language, and its README is the
authority on it. This file says how the site uses it and what the site adds.

## The idea

Steel under one light from the upper left, dark by default. The interface stays grey so that the
pictures can have the colour. Nothing extra: if a line, an icon or a box can go, it goes.

1. **One light**, from above and a little to the left, for every piece and every picture.
2. **Depth says something.** Raised can be pressed or holds content, sunken takes something in,
   bright is on. What does none of these is flat.
3. **Brightness, not colour, marks what is on.** Red is for deleting and for errors.
4. **Everything can be read**, over a picture too.

Avoid: colour in the interface, pill shapes, a second typeface, shadows that aren't Harpia's, glass on a plain
page, plates inside plates, uppercase labels, emoji, a component library.

## Where the values live

- `vendor/harpia/` is an unchanged copy of Harpia at a pinned commit. Never edit it.
- `scripts/harpia.mjs` makes `src/generated/harpia.css` from it, adding the rule that applies the
  light colours when the system asks for them and no theme is chosen.
- `src/app/globals.css` gives the tokens Tailwind names and holds the few rules only this site needs.
  The default Tailwind palette is cleared, so `text-red-500` doesn't exist.

## Surfaces

| Class | When |
|---|---|
| `h-page` | On `body` |
| `h-plate` | Cards, groups of rows, the bar on a plain page, secondary buttons |
| `h-lit` | The main button, what is on, vx's part of a bar. One main button in a group |
| `h-groove` | Fields, and the track of a bar |
| `h-glass` | Only over a picture: the home page's bar and second button |

Rows that belong together share one plate with thin dividers (`divide-y divide-fg/8`).

## Colour

| Tailwind name | Use |
|---|---|
| `page`, `plate`, `container`, `high`, `groove` | Backgrounds, from far to near |
| `fg` | Text |
| `dim` | Second lines, figures, dates. Still 4.5:1 or more on every surface |
| `line` | Dividers and the underline of links |
| `lit`, `on-lit` | Bright steel and the text on it |
| `chosen`, `on-chosen` | The current page, a row under the pointer |
| `accent` | Focus rings |
| `danger` | Deleting and errors |

Both themes come from these names. Write a colour once; use the `light:` variant only where the
themes differ in kind, as the pictures do. Two values are the site's own: `--field-edge`, a ring
around fields at 3:1, because a groove alone is too close to its plate, and `--danger`, the red of
Harpia's terminal palette.

## Type

Inter, from the site itself. Weight and size make the order, not colour.

| Role | Size | Weight |
|---|---|---|
| The home page's line | `clamp(56px, 11vw, 132px)`, tracking -0.045em | 700 |
| Page title (`TITLE` in `shell.tsx`) | `clamp(36px, 6vw, 56px)` | 700 |
| Section heading (`HEADING`) | `clamp(26px, 3.6vw, 34px)` | 700 |
| Card title | 21px | 600 |
| Leading text | 17 to 23px | 400 |
| Body | 15px, long text 17px (`.prose`) | 400 |
| Figures, dates, the foot | 14px; 13px at the smallest, 12px only for a chart's axis and source numbers | 400 |

Numbers that line up use `tabular-nums`.

## Shape and space

No pills. Harpia's controls are fully round and its cards 24; vx finds that too round here, so the
site has its own radii: `rounded-card` 16, `rounded-window` 14 (the bar and dialogs), `rounded-menu`
12, `rounded-control` 10 (buttons, fields), `rounded-item` 8 (what lies inside a bar or a menu),
`rounded-tag` 6, `rounded-bar` 3 (charts). What lies inside is less round than what holds it, and
`rounded-full` isn't used. Distances are multiples of 4, and cards are 10 apart (`gap-2.5`). The
column is `WRAP`: 1080px at most, with 16px beside it on a phone and 24px from there up. `Shell`
lays out every page but the home page and the projects.

## Pictures

Each project has one abstract picture about what it does, in a night and a day version, and the
home page has its own. They are rendered by `art/render.cpp`; `art/README.md` says what each scene
means. Few large shapes, real materials, the same light, one warm colour among the steel.

- No screenshots and no logos. A picture must not look like a logo that already exists.
- Show one with `Art`. It holds both versions and only the visible one is fetched.
- `alt` says what the picture shows, in both languages, in the project's front matter.
- Text over a picture needs a shade of the page's colour under it. `e2e/picture.spec.ts` and, for the
  live one, `e2e/strands.spec.ts` measure the contrast of the home page's words against every pixel
  behind them.

## Charts

One hue, from the groove to bright steel. Every bar has its name and number written beside it, so
nothing rests on colour or length alone. The calendar can be read with the arrow keys, and its
months are also a table under "By month". Figures are real or the chart isn't there.

## Forms

Labels are visible above the field (`Field`). An error is a sentence under its field, tied with
`aria-describedby`, in `danger`. What was typed stays after an error. One of a few is a `.seg`: a
groove with the chosen one lit. Buttons are 44px high, fields 48px.

## Icons

Plain lines in the colour of the text, from `icons.tsx`, 16 to 20px. An icon alone in a button has a
name for screen readers. An arrow out marks links that leave the site.

## Motion

A project's picture moves from its card into its page and back (`ViewTransition`), and a button
sinks a hair when pressed. With reduced motion all of it jumps to the end.

The home page's strands are the one live picture (`src/lib/strands/`, no library). They are real
shapes, drawn for every frame at the screen's own resolution, with WebGPU where the browser has it
and WebGL 2 elsewhere, from the same shading source. They swell and sway by themselves; the pointer
drags them, a click plucks them, and they push each other. A lamp and the viewer follow the pointer.
Light runs along a strand when the pointer comes onto it, when a visitor arrives and, down the amber
one, for a push.

- The rendered picture is there first, and the first live frame shows the same, so nothing jumps. It
  stays where neither WebGPU nor WebGL 2 is there, or where they are too slow.
- What moves for longer than five seconds can be paused (WCAG 2.2.2): the button on the picture does
  that. With reduced motion the strands are drawn once and lie still until the visitor starts them.
- Nothing is drawn while the picture is off screen or the tab is hidden.
- The shade under the words lies over the canvas, so they can be read whatever moves behind them.
- Never draw it below one pixel per point: blurred strands look worse than a still picture. Slow
  graphics follow fewer rays first (`pace.ts`).

Nothing else moves by itself or on scroll.

## Copy

- Every sentence is in `src/lib/i18n/en.ts` and `es.ts`; a missing key is a type error. Project text
  is in `content/projects/<slug>.md` and `<slug>.es.md`.
- Sentence case, active voice, plain words. No exclamation marks, no em dashes, no marketing words
  ("elevate", "seamless", "unleash", "next-gen"), no taglines.
- The interface speaks as vx where vx is the one acting ("I'm open to jobs"). Descriptions,
  metadata and the model speak about vx, with "they".
- Spanish is Uruguayan (`es-UY`): vos, "Escribime". It doesn't give vx a gender. Technical words
  people really use stay in English. vx approves new Spanish text.
- Only what is true: descriptions come from the repositories' READMEs, figures from GitHub. If a
  project is early or unfinished, its page says so.

## Accessibility

WCAG 2.2 AA in both themes and both languages: one `h1` inside `main`, headings without gaps,
landmarks, a skip link, a 2px `accent` ring on everything focusable, targets of at least 24px, no
sideways scroll at 375px. No shortcut on a single key (2.1.4): search opens with Ctrl+K or ⌘K.
In forced colours the plates keep their edge and the ring uses `Highlight`.

## Adding things

- **A page:** a view in `src/views/`, a route in `src/app/(en)/` and one in `src/app/es/`, its
  messages, its Markdown twin, its share image in `scripts/share-images.mjs`, its sitemap entry and
  its `llms.txt` line, all in the same change. Then add it to the lists in `e2e/`.
- **A component:** build it from the surfaces above. If it needs a new rule, add the smallest one to
  `globals.css` and to this file.
- **A colour:** it almost certainly exists. If not, it belongs in Harpia first.
- **A project:** the two Markdown files, a scene in `art/render.cpp` with its line in
  `art/README.md`, then `art/render.sh` and `pnpm build`. Only vx's own public work.
- **A change to the look itself:** make it in Harpia, then update `vendor/harpia/` as its README says.
