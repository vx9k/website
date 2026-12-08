import type { ReactNode } from "react";
import { bare, contact, intro, site } from "@/app/content";

/** The facade every page is, printed in two inks: void and limestone, and
 *  a red stamp.
 *
 *  The lintel, a limestone bar across the top with the name, the role and
 *  the status stamped into it; the page's slabs; and the plinth, a second
 *  limestone bar with the ways to reach vx. Above everything, Print: the
 *  toner grit over the whole page, and the photocopy filter the display
 *  type runs through (`.xerox` in globals.css). Both are inline SVG: the
 *  CSP allows no `data:` images, and they're a few hundred bytes. */
export default function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="facade">
      <Print />
      <header className="lintel">
        <a href="/" className="wordmark xerox" aria-label={`${site.name}, home`}>
          {intro.name}
        </a>
        <p className="plate lintel-role">{intro.role}</p>
        <p className="plate status">
          <span aria-hidden className="stamp" />
          {intro.status}
        </p>
      </header>

      <main id="main" tabIndex={-1} className="focus:outline-none">
        {children}
      </main>

      <footer className="plinth">
        <ul className="plinth-links">
          <li>
            <a href={`mailto:${contact.email}`} className="plate plinth-link">
              {contact.email}
            </a>
          </li>
          <li>
            <a href={site.github} className="plate plinth-link">
              {bare(site.github)}
            </a>
          </li>
          <li>
            <a href={site.x} className="plate plinth-link">
              {bare(site.x)}
            </a>
          </li>
          <li>
            <a href={site.source} className="plate plinth-link">
              Source for this site
            </a>
          </li>
        </ul>
      </footer>
    </div>
  );
}

/** The print: noise cut hard into specks (no soft steps, like toner), laid
 *  over the page with difference blending, so a speck shows limestone on
 *  void and void on limestone. And the photocopy filter: the glyphs'
 *  edges pushed about by fine noise, then cut back to one ink, so they
 *  come out bitten like a copied tape cover. */
function Print() {
  return (
    <svg aria-hidden className="print" width="100%" height="100%">
      <filter id="grit" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={13} stitchTiles="stitch" />
        <feColorMatrix type="matrix" values="0 0 0 0 0.86  0 0 0 0 0.84  0 0 0 0 0.8  9 0 0 0 -6.1" />
        <feComponentTransfer>
          <feFuncA type="discrete" tableValues="0 1" />
        </feComponentTransfer>
      </filter>
      <filter id="xerox" x="-2%" y="-2%" width="104%" height="104%">
        <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves={2} seed={7} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" xChannelSelector="R" yChannelSelector="G" result="d" />
        <feComponentTransfer in="d">
          <feFuncA type="discrete" tableValues="0 0 1 1" />
        </feComponentTransfer>
      </filter>
      <rect width="100%" height="100%" filter="url(#grit)" />
    </svg>
  );
}
