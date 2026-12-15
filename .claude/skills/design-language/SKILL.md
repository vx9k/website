---
name: design-language
description: The look of kthread.dev, "direction C" (dark cinematic): colour tokens, type, layout, banners and cards, forms, the admin, motion, copy voice and accessibility, plus how to add a page, component or colour. Use for any visual, layout, styling or copy change to the site, and before building any page of the plan.
---

# kthread.dev design language: direction C

vx chose this direction on 2026-12-15 from three mockups. The approved four-page mockup is `reference/direction-c-mockup.html` (open it in a browser). It is a reference for feel and layout, not for exact values: where it differs from this file, this file wins. In particular the mockup's darker grey `#5f5e5a` fails contrast and is not used for text.

## The idea

Near-black, soft-lit, quiet. The screenshots carry the colour; everything else stays out of their way. A page is a single column of framed banners and short text, with one face, two text colours and hairlines. It should feel like the landing page of a small game studio, not a template.

Keep: restraint, real screenshots, generous space, hairline frames, grey for everything secondary.
Avoid: gradients outside banners and the one background glow, rounded corners, drop shadows, coloured text, icons beyond `↗ ← ★ ◉ ·`, emoji, a second typeface, a light theme, component-library looks (rounded pills, soft shadows, cards with padding everywhere).

## Tokens

All colours are tokens in `src/app/globals.css`; never use a raw hex in a component.

```css
@theme {
  --color-bg: #0b0b0c;          /* page */
  --color-fg: #e9e7e2;          /* primary text, primary button fill */
  --color-muted: #8b8a86;       /* all secondary text: 5.7:1 on bg */
  --color-line: #232326;        /* hairline frames and dividers */
  --color-line-strong: #3a3a3e; /* field borders, ghost buttons, notices */
  --color-flag: #d9a25b;        /* moderation flags in /admin only */
  --font-sans: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
}
```

Contrast on `bg`: `fg` 15.9:1, `muted` 5.7:1, `flag` 8.7:1. Every text colour must stay at 4.5:1 or more; check any new one before adding it. There are exactly two text colours on public pages: `fg` and `muted`. Hierarchy beyond that comes from size and weight, not more greys.

The background: `bg` with one soft glow, `radial-gradient(ellipse at 15% 0%, #1f2a2633, transparent 55%)`, fixed to the top left of the page. It's the only decorative gradient.

## Type

One face: Geist (the `geist` package through `next/font`), weights 400 and 500 only.

| Role | Size / line height | Weight | Tracking | Colour |
|---|---|---|---|---|
| Page heading (`h1`) | 2.25rem / 1.1 (phone 1.75rem) | 500 | -0.025em | fg; a second line may be muted |
| Project title on a card | 1rem / 1.4 | 400 | 0 | fg |
| Body | 0.875rem / 1.6 | 400 | 0 | fg or muted |
| Meta (figures, dates, nav) | 0.75rem / 1.5 | 400 | 0 | muted |
| Section label (`h2` in admin and project pages) | 0.6875rem / 1.4, uppercase | 500 | 0.08em | muted |

Sentence case everywhere except the small uppercase section labels, which are set uppercase by CSS, not in the source.

## Layout

- One column, `max-w-[56rem]`, centred, `px-8` (phone `px-5`). No sidebars.
- Nav at the top: `vx` on the left (link home), `Work · Guestbook · GitHub ↗` on the right in `muted`; the current page in `fg`. Meta size.
- Big vertical rhythm around the heading (about `mt-14 mb-10`), then tight spacing between cards (`gap-2.5`).
- Footer: a `line` hairline, then `◉ <n> views` on the left and `Leave a note in the guestbook` on the right (no arrow: `↗` is for links that leave the site), meta size, `muted`.

## Banners and cards

- **Card:** a `border border-line` frame with no radius. Banner on top, then a row with the title and one-line description on the left (muted description) and figures on the right (`★ 1 · C · updated 3 days ago`, meta, muted, no wrap). Padding `px-4 py-3.5`.
- **Banner:** the screenshot fills the frame (`object-cover`) and fades into `bg` at the bottom (`linear-gradient(180deg, transparent 45%, var(--color-bg))` over it). Aspect ratios: lead card 21:9, other cards 3:1, project page header 12:5 with the title sitting in the fade.
- **Order:** the lead project (Hemalith) gets the large banner; the rest get the shorter one. More than three projects: the rest go two to a row under 64rem and one to a row below.
- **Hover:** the card's banner lifts 2px and brightens (`brightness(1.08)`) over 150ms ease-out, only under `motion-safe:`. Focus shows the focus ring on the whole card link.
- **Screenshots** on a project page: a strip, first one wide (`grid-cols-[2fr_1fr_1fr]`, phone one column), framed like cards; each opens full size in a native `<dialog>`.
- Images always go through `next/image` (the custom loader resizes on Cloudflare); every screenshot gets real `alt` text describing what it shows.

## Tags, buttons and fields

- **Tag (pill):** `border border-line-strong`, no radius, `px-2`, meta size, muted. Used for language, stars and dates on project pages and for moderation reasons in admin (`flag` colour and a `flag`-tinted border there only).
- **Primary button:** `bg-fg text-bg`, `px-3.5 py-1.5`, 0.75rem, weight 500, no radius. One per form.
- **Ghost button:** transparent, `border border-line-strong`, `text-fg`, same size.
- **Field:** `border border-line-strong`, transparent background, `px-2.5 py-2`, body size; placeholder in muted. Labels are visible text above the field (muted, meta size), not placeholders alone.
- **Notice** (after signing the guestbook): a `border-line-strong` frame, body size, `fg`, no icon.
- Button and field targets are at least 24 px tall.

## Organization list

- The home page's last section: the org's name as the section label (linking out, `↗`), then a list divided by `line` hairlines (`py-3`). Each row: the repo name in `fg` (`h3`, body size, underlined link with `↗`), figures on the right in muted meta size (`★ 7 · Rust · 446 of 815 commits by me`, wrapping under the name on phones), the GitHub description beneath in muted body size.
- Descriptions are GitHub's words with emoji removed (`withoutEmoji` in `src/lib/format.ts`), since the design has none.

## Guestbook and admin

- Guestbook notes: a list divided by `line` hairlines (`py-3`); the name in `fg` (with `· site ↗` in muted if given), the relative date on the right in muted meta size, the note in muted body size beneath. Masked words show as their first letter and asterisks.
- The form sits above the list: name and website side by side (`grid-cols-[1fr_2fr]`, stacked on phones), the note full width, then Turnstile on the left and `0 / 280` plus Sign on the right.
- Admin keeps the public look: count tiles (framed, label in muted meta size, number at 1.25rem), then the queue, one framed item per note with the reason tag in `flag`, the note unmasked, then Approve (primary) and Delete (ghost).

## Motion

The only motion is the card hover and the dialog opening (opacity and a 4px rise over 150ms). Both sit behind `motion-safe:`; under `prefers-reduced-motion` nothing moves. No scroll animations, no parallax, no animated backgrounds, no animation libraries.

## Copy

- Plain, short, sentence case, active voice. No exclamation marks, no em dashes, no marketing words ("elevate", "seamless", "unleash", "next-gen"), no taglines.
- Project descriptions start from the repo's GitHub description, word for word. Text vx hasn't supplied stays a visible `[slot]` in square brackets; never write copy about vx yourself.
- Numbers are real (from KV) or absent; never a placeholder number on a live page.
- Arrows: `↗` for links that leave the site, `←` for back. Separators: ` · `.

## Accessibility

- One `h1` per page; headings without gaps; landmarks (`header`, `nav`, `main`, `footer`); a skip link as the first focusable element.
- Focus: a 2px `fg` outline offset 2px on everything focusable, never removed.
- Contrast as in Tokens. Don't put muted text on a banner; text over an image sits in the bottom fade, where the background is effectively `bg`.
- Targets at least 24 px. No sideways scroll at 375 px.
- Forced colours: frames use `border` so they survive; banners keep their images; the focus outline uses `Highlight`.

## Adding things

- **A page:** use the nav, the column, the heading role and the footer; add its Markdown twin, sitemap entry and `llms.txt` line in the same change (see AGENTS.md); check axe and the widths listed in AGENTS.md.
- **A component:** build it from the pieces here (frame, banner, tag, buttons, field, list). If it needs something new, add the smallest new rule to this file in the same change.
- **A colour:** only if no token fits, only as a token, only after checking 4.5:1 on `bg` for text, and add it to the table above. Public pages stay at two text colours.
- **A project:** a Markdown file in `content/projects/` plus its banner and screenshots in `public/work/<slug>/`; vx's own public repos only.
