import type { ReactNode } from "react";
import { bare, contact, site } from "@/app/content";
import Sky from "./Sky";

/** The scene every page is: a marble block under a dark sky, standing on
 *  its steps, after the Italian Rationalist facades vx chose (December
 *  2026). Printed in two inks, void and limestone, like a black-and-white
 *  photograph.
 *
 *  The sky (Sky.tsx, dithered clouds) fills the scene behind the page's
 *  building; the steps run the full width under it; the ground below
 *  carries the ways to reach vx. Over everything, the grain: an inline SVG
 *  (the CSP allows no `data:` images) of hard specks blended by
 *  difference, so it shows on both inks. */
export default function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <Grain />
      <main id="main" tabIndex={-1} className="scene focus:outline-none">
        <Sky />
        {children}
        <div aria-hidden className="steps">
          <span />
          <span />
          <span />
          <span />
        </div>
      </main>

      <footer className="ground">
        <ul className="ground-links">
          <li>
            <a href={`mailto:${contact.email}`} className="plate address ground-link">
              {contact.email}
            </a>
          </li>
          <li>
            <a href={site.github} className="plate address ground-link">
              {bare(site.github)}
            </a>
          </li>
          <li>
            <a href={site.x} className="plate address ground-link">
              {bare(site.x)}
            </a>
          </li>
          <li>
            <a href={site.source} className="plate ground-link">
              Source for this site
            </a>
          </li>
        </ul>
      </footer>
    </div>
  );
}

/** Noise cut hard into specks, like the grain of a print. */
function Grain() {
  return (
    <svg aria-hidden className="grain" width="100%" height="100%">
      <filter id="grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={13} stitchTiles="stitch" />
        <feColorMatrix type="matrix" values="0 0 0 0 0.86  0 0 0 0 0.84  0 0 0 0 0.8  9 0 0 0 -6.1" />
        <feComponentTransfer>
          <feFuncA type="discrete" tableValues="0 1" />
        </feComponentTransfer>
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  );
}
