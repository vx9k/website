import { doors, contact, intro, showcase, site, skills, title } from "../content";
import { day, github } from "../github";

// The page as Markdown, for agents: src/worker.ts serves it at "/" to
// requests that ask for text/markdown, and it's also at /index.md. It's
// written from the same content as the page, so the two can't drift.
export const dynamic = "force-static";

function markdown() {
  const lines = [`# ${site.title}`, "", intro.status, "", showcase.join(", "), "", `## ${title("work")}`, "", `${doors.work.spec} <${site.github}>`];

  lines.push(
    "",
    `## ${title("repos")}`,
    "",
    `Refreshed from GitHub on ${day(github.generated)}.`,
    "",
    `- Commits: ${github.commits.toLocaleString("en-US")}`,
    `- Public repositories: ${github.repos.length}`,
  );
  if (github.calendar) lines.push(`- Contributions in the year to ${day(github.calendar.end)}: ${github.calendar.total.toLocaleString("en-US")}`);
  lines.push("", "Languages, by bytes of code:", "", ...github.languages.map((l) => `- ${l.name}: ${l.share.toFixed(1)}%`));

  lines.push("", `## ${title("skills")}`);
  for (const g of skills) lines.push("", `### ${g.group}`, "", ...g.items.map((item) => `- ${item}`));

  lines.push(
    "",
    `## ${title("contact")}`,
    "",
    contact.heading,
    "",
    contact.body,
    "",
    `- Email: <mailto:${contact.email}>`,
    `- GitHub: <${site.github}>`,
    `- X: <${site.x}>`,
    `- Source for this site: <${site.source}>`,
  );

  return lines.join("\n") + "\n";
}

export function GET() {
  return new Response(markdown(), { headers: { "content-type": "text/markdown; charset=utf-8" } });
}
