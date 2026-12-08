import Frame from "@/components/site/Frame";
import Sheet, { opens } from "@/components/site/Sheet";
import Telemetry from "@/components/site/Telemetry";
import { bare, contact, intro, site, skills, title, work } from "./content";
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
    jobTitle: intro.role,
    url: site.url,
    email: `mailto:${contact.email}`,
    sameAs: [site.github, site.x],
  },
}).replace(/</g, "\\u003c");

// GitHub's totals for the work slab and the Repositories dialog.
const n = github.repos.length;
const repos = `${n} public ${n === 1 ? "repository" : "repositories"}`;
const tags = github.languages.slice(0, 5).map((l) => l.name);

// The dialogs' buttons in the rail, each a full-width row with its index.
const dialogs = (["repos", "skills", "contact"] as const).map((id, i) => (
  <li key={id}>
    <button type="button" {...opens(id)} aria-haspopup="dialog" className="rail-row">
      {title(id)}
      <span aria-hidden className="idx">
        {String(i + 1).padStart(2, "0")}
      </span>
    </button>
  </li>
));

// One screen: the beam (the name and the role), the line on what vx does,
// the work as one slab that opens GitHub, and the contribution telemetry.
// Repositories, Skills and Contact open in dialogs from the rail.
export default function Home() {
  return (
    <>
      <Frame nav={dialogs}>
        <section className="beam-slab">
          <h1 className="beam">
            <span className="beam-name">{intro.name}</span> <span className="beam-role">{intro.role}</span>
          </h1>
        </section>

        <p className="lede-slab">{intro.lede}</p>

        <section aria-labelledby="work-title" className="work-slab">
          <a href={site.github} className="work-link">
            <span aria-hidden className="idx">
              01
            </span>
            <h2 id="work-title" className="work-title">
              {title("work")}
            </h2>
            <span className="meta work-meta">
              <span className="text-ash">
                {plural(github.commits, "commit")} across {repos}
              </span>
              <span className="tags">
                {tags.map((t) => (
                  <span key={t} className="tag">
                    {t}
                  </span>
                ))}
              </span>
              <span>{bare(site.github)}</span>
            </span>
          </a>
        </section>

        <Telemetry />
      </Frame>

      <Sheet id="repos" title={title("repos")} sub={`Refreshed from GitHub on ${day(github.generated)}`}>
        <div className="flex flex-col gap-10">
          <p className="max-w-[60ch] text-pretty">{work.line} A workflow reads these totals from GitHub every day.</p>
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
            <p className="text-ash">By bytes of code across my public repositories.</p>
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
        <p className="max-w-[52ch] text-pretty text-ash">{contact.body}</p>
        <ul className="mt-6 flex flex-col gap-3 text-lg">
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
          <li className="text-base">
            <a href={site.source} className="link inline-flex min-h-6 items-center text-ash">
              Source for this site
            </a>
          </li>
        </ul>
      </Sheet>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
    </>
  );
}
