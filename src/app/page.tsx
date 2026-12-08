import Copier from "@/components/site/Copier";
import Frame from "@/components/site/Frame";
import Sheet, { opens } from "@/components/site/Sheet";
import { bare, bays, contact, showcase, site, skills, title } from "./content";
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

// The colonnade's bays, in order: each one's door (a link or a dialog), its
// line of copy and its plate of figures, from the GitHub data and the lists
// in content.ts.
const colonnade = [
  { id: "work", href: site.github, plate: github.languages.slice(0, 3).map((l) => l.name).join(" / ") },
  { id: "repos", plate: `${plural(github.commits, "commit")} / ${repos}` },
  { id: "skills", plate: skills.map((g) => g.group).join(" / ") },
  { id: "contact", plate: contact.email, address: true },
] as const;

// The facade: the monolith (the skills at full height,
// beside it), then the colonnade of four recessed bays, each a door. Work
// opens GitHub; the others open their dialogs.
export default function Home() {
  return (
    <>
      <Frame>
        <section className="monolith">
          <Copier />
          {/* The page's heading, for assistive technology: VX is on the
              lintel already, and once is enough to see. */}
          <h1 className="sr-only">{site.name}</h1>
          <ul aria-label={title("skills")} className="showcase xerox">
            {showcase.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>

        <nav aria-label="Index" className="colonnade">
          <ul className="bays">
            {colonnade.map((b, i) => {
              const inside = (
                <>
                  <span className="plate bay-serial">
                    <span aria-hidden className="stamp" />
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="bay-title xerox">{title(b.id)}</span>
                  <span className="bay-foot">
                    <span className="bay-spec">{bays[b.id].spec}</span>
                    <span className={"address" in b ? "plate address" : "plate"}>{b.plate}</span>
                  </span>
                </>
              );
              return (
                <li key={b.id} className="bay-cell">
                  {"href" in b ? (
                    <a href={b.href} className="bay">
                      {inside}
                    </a>
                  ) : (
                    <button type="button" {...opens(b.id)} aria-haspopup="dialog" className="bay">
                      {inside}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </Frame>

      <Sheet id="repos" title={title("repos")} sub={`Refreshed from GitHub on ${day(github.generated)}`}>
        <div className="flex flex-col gap-10">
          <p className="max-w-[60ch] text-pretty">{bays.work.spec} A workflow reads these totals from GitHub every day.</p>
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
