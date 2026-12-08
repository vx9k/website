import Frame from "@/components/site/Frame";
import Sheet, { opens } from "@/components/site/Sheet";
import { bare, contact, doors, intro, showcase, site, skills, title } from "./content";
import { day, github, plural } from "./github";

// Structured data for search engines: vx, and where vx's work is. It's a
// data block, not a script, so the CSP doesn't apply to it; "<" is escaped
// so nothing in it can close the tag.
const jsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  mainEntity: {
    "@type": "Person",
    name: site.name,
    knowsAbout: showcase,
    url: site.url,
    email: `mailto:${contact.email}`,
    sameAs: [site.github, site.x],
  },
}).replace(/</g, "\\u003c");

const n = github.repos.length;
const repos = `${n} public ${n === 1 ? "repository" : "repositories"}`;

// The doors on the ground floor, in order: each one's way in (a link or a
// dialog) and the figure carved beside it, from the GitHub data and the
// lists in content.ts.
const groundFloor = [
  { id: "work", href: site.github, plate: github.languages.slice(0, 3).map((l) => l.name).join(" / ") },
  { id: "repos", plate: `${plural(github.commits, "commit")} / ${repos}` },
  { id: "skills", plate: skills.map((g) => g.group).join(" / ") },
  { id: "contact", plate: contact.email, address: true },
] as const;

// The upper floors of the frame: open bays with a rail across each, empty.
const floors = Array.from({ length: 12 }, (_, i) => i);

// The facade: a marble block, its left part an open frame (three floors of
// empty bays over a ground floor of four doors), its right part a blank
// wall with VX cut into it. Work opens GitHub; the others open dialogs.
export default function Home() {
  return (
    <>
      <Frame>
        <div className="block">
          <div className="wall">
            <h1 className="inscription">{intro.name}</h1>
            <p className="plate status">
              <span aria-hidden className="stamp" />
              {intro.status}
            </p>
          </div>
          <div className="frame">
            <div aria-hidden className="floors">
              {floors.map((f) => (
                <span key={f} className="bay" />
              ))}
            </div>
            <nav aria-label="Index">
              <ul className="doors">
                {groundFloor.map((d) => {
                  const inside = (
                    <>
                      <span className="door-title">{title(d.id)}</span>
                      <span className={"address" in d ? "plate address" : "plate"}>{d.plate}</span>
                    </>
                  );
                  return (
                    <li key={d.id} className="door-cell">
                      {"href" in d ? (
                        <a href={d.href} className="door">
                          {inside}
                        </a>
                      ) : (
                        <button type="button" {...opens(d.id)} aria-haspopup="dialog" className="door">
                          {inside}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>
      </Frame>

      <Sheet id="repos" title={title("repos")} sub={`Refreshed from GitHub on ${day(github.generated)}`}>
        <div className="flex flex-col gap-10">
          <p className="max-w-[60ch] text-pretty">{doors.work.spec} A workflow reads these totals from GitHub every day.</p>
          <dl className="totals">
            <div>
              <dt>Commits</dt>
              <dd>{github.commits.toLocaleString("en-US")}</dd>
            </div>
            <div>
              <dt>Public repositories</dt>
              <dd>{github.repos.length}</dd>
            </div>
            {github.calendar && (
              <div>
                <dt>Contributions this year</dt>
                <dd>{github.calendar.total.toLocaleString("en-US")}</dd>
              </div>
            )}
          </dl>
          <section aria-labelledby="langs-title" className="flex flex-col gap-4">
            <h3 id="langs-title" className="sheet-h3">
              Languages
            </h3>
            <p>By bytes of code across my public repositories.</p>
            <ul className="langs">
              {github.languages.map((l) => (
                <li key={l.name} className="lang">
                  <span>{l.name}</span>
                  <span aria-hidden className="lang-bar">
                    {Array.from({ length: 24 }, (_, i) => (
                      <i key={i} className={i < Math.round((l.share / 100) * 24) ? "on" : undefined} />
                    ))}
                  </span>
                  <span className="text-right tabular-nums">{l.share.toFixed(1)}%</span>
                </li>
              ))}
            </ul>
          </section>
          <p>
            <a href={`${site.github}?tab=repositories`} className="link inline-flex min-h-6 items-center">
              All repositories on GitHub
            </a>
          </p>
        </div>
      </Sheet>

      <Sheet id="skills" title={title("skills")} sub="What I work with">
        <dl className="grid gap-8 sm:grid-cols-2">
          {skills.map((g) => (
            <div key={g.group} className="flex flex-col gap-2">
              <dt className="label">{g.group}</dt>
              {g.items.map((item) => (
                <dd key={item}>{item}</dd>
              ))}
            </div>
          ))}
        </dl>
      </Sheet>

      <Sheet id="contact" title={title("contact")} sub={contact.heading}>
        <p className="max-w-[52ch] text-pretty">{contact.body}</p>
        <ul className="mt-6 flex flex-col gap-3">
          <li>
            <a href={`mailto:${contact.email}`} className="link inline-flex min-h-6 items-center">
              {contact.email}
            </a>
          </li>
          <li>
            <a href={site.github} className="link inline-flex min-h-6 items-center">
              {bare(site.github)}
            </a>
          </li>
          <li>
            <a href={site.x} className="link inline-flex min-h-6 items-center">
              {bare(site.x)}
            </a>
          </li>
          <li>
            <a href={site.source} className="link inline-flex min-h-6 items-center">
              Source for this site
            </a>
          </li>
        </ul>
      </Sheet>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
    </>
  );
}
