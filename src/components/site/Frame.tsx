import type { ReactNode } from "react";
import { bare, contact, intro, site } from "@/app/content";
import { MotionScript, MotionToggle } from "./Motion";

/** The one screen every page is: a rail on the left and the slabs beside it.
 *
 *  The rail is the structure: the wordmark, the status and the dialogs'
 *  buttons at its head, the motion switch and the ways to reach vx at its
 *  foot, bounded by one vertical seam. Under 64rem it folds into a bar
 *  across the top (the head) and one across the bottom (the foot), and the
 *  slabs stack between them. The slabs take whatever height is left, so the
 *  whole thing is one screen at every size. */
export default function Frame({ nav, children }: { nav?: ReactNode; children: ReactNode }) {
  return (
    <div className="frame">
      <header className="rail-head">
        <div className="brand">
          <a href="/" className="wordmark" aria-label={`${site.name}, home`}>
            {intro.name}
          </a>
          <p className="status">
            <span aria-hidden className="status-mark" />
            {intro.status}
          </p>
        </div>
        {nav && (
          <nav aria-label="More">
            <ul className="rail-nav">{nav}</ul>
          </nav>
        )}
      </header>

      <main id="main" tabIndex={-1} className="slabs focus:outline-none">
        {children}
      </main>

      <footer className="rail-foot">
        <MotionToggle />
        <MotionScript />
        <ul className="reach">
          <li>
            <a href={`mailto:${contact.email}`} className="reach-link">
              {contact.email}
            </a>
          </li>
          <li>
            <a href={site.github} className="reach-link">
              {bare(site.github)}
            </a>
          </li>
          <li>
            <a href={site.x} className="reach-link">
              {bare(site.x)}
            </a>
          </li>
        </ul>
      </footer>
    </div>
  );
}
