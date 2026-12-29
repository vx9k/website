import { languageShares, timeline, totals } from "./activity";
import { monthName, withoutEmoji } from "./format";
import type { GithubData, OrgContributions, RepoFigures } from "./github/types";
import { FORMAT, getMessages, type Locale, localePath } from "./i18n";
import { markdownPathFor, twinPath } from "./negotiate";
import type { PublishedNote } from "./notes";
import { ALSO_PUBLIC, artOf, ORG, ORG_NAME, type Project, repoOf, sourceOf } from "./projects";
import { GITHUB_PROFILE, SITE_URL } from "./site";

// Twins are built from the same data and the same messages as the pages; nothing here is
// written by hand beyond how the parts are put together.

const day = (iso: string) => iso.slice(0, 10);
const twinUrl = (locale: Locale, path: string) =>
	`${SITE_URL}${twinPath(localePath(locale, path))}`;
const number = (n: number, locale: Locale) => n.toLocaleString(FORMAT[locale]);

/** Backslash-escapes Markdown's control characters, for text that came from visitors. */
export function escapeMarkdown(text: string): string {
	// Visitor text always follows a list marker, so line-start syntax (1., -, +) is inert.
	return text.replace(/[\\`*_{}[\]()#|<>~!]/g, "\\$&");
}

// Parentheses would end a Markdown link target early.
const safeUrl = (url: string) =>
	url.replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\s/g, "%20");

/** vx's share of the commits when others have some too, or just the number. */
function commitsLine(f: RepoFigures, locale: Locale): string {
	const t = getMessages(locale).project;
	return f.commits < f.totalCommits ? t.share(f.commits, f.totalCommits) : t.commits(f.commits);
}

function figuresLine(f: RepoFigures, locale: Locale): string {
	const t = getMessages(locale).project;
	return [commitsLine(f, locale), t.stars(f.stars), f.language, t.pushed(day(f.pushedAt))]
		.filter(Boolean)
		.join(" · ");
}

function orgLines(org: OrgContributions, shown: Set<string>, locale: Locale): string[] {
	const t = getMessages(locale).project;
	return org.repos
		.filter((r) => !shown.has(r.name))
		.map((r) => {
			const text = r.description ? withoutEmoji(r.description) : "";
			const sentence = text && !/[.!?]$/.test(text) ? `${text}.` : text;
			const facts = [r.language, t.stars(r.stars), t.share(r.commits, r.totalCommits)]
				.filter(Boolean)
				.join(", ");
			return `- [${escapeMarkdown(r.name)}](${r.url}): ${sentence ? `${escapeMarkdown(sentence)} ` : ""}${facts}.`;
		});
}

export function homeMarkdown(projects: Project[], gh: GithubData | null, locale: Locale): string {
	const t = getMessages(locale);
	const lines = [
		"# vx",
		"",
		t.home.line,
		"",
		t.home.who,
		"",
		t.home.what,
		"",
		`${t.home.open}. ${t.home.availabilityText} [${t.home.write}](${twinUrl(locale, "/contact")}).`,
		"",
		`## ${t.home.work}`,
		"",
	];
	for (const p of projects) {
		lines.push(
			`### [${p.title}](${twinUrl(locale, `/work/${p.slug}`)})`,
			"",
			p.text[locale].description,
			"",
		);
		const f = gh?.repos[repoOf(p)];
		if (f) lines.push(figuresLine(f, locale), "");
		lines.push(`${t.project.source}: ${f?.url ?? sourceOf(p)}`, "");
	}
	lines.push(`## ${t.home.also}`, "");
	for (const repo of ALSO_PUBLIC) lines.push(`- [${repo}](${GITHUB_PROFILE}/${repo})`);
	if (gh?.org) {
		const shown = new Set(projects.filter((p) => p.owner === ORG).map((p) => p.repo));
		lines.push(...orgLines(gh.org, shown, locale));
	}
	lines.push("");
	if (gh)
		lines.push(
			`## ${t.home.activity}`,
			"",
			`${t.activity.contributionsYear(gh.calendar.total)}. [${t.home.activityMore}](${twinUrl(locale, "/activity")}).`,
			"",
		);
	lines.push(
		`- [${t.guestbook.title}](${twinUrl(locale, "/guestbook")})`,
		`- [GitHub](${GITHUB_PROFILE})`,
		"",
	);
	return lines.join("\n");
}

export function projectMarkdown(p: Project, gh: GithubData | null, locale: Locale): string {
	const t = getMessages(locale).project;
	const text = p.text[locale];
	const f = gh?.repos[repoOf(p)];
	const lines = [`# ${p.title}`, "", `> ${text.description}`, ""];
	if (p.tags.length) lines.push(`${t.tags}: ${p.tags.join(", ")}`, "");
	lines.push(`![${escapeMarkdown(text.alt)}](${SITE_URL}${artOf(p.slug, "night")})`, "");
	lines.push(text.bodyMarkdown, "", `## ${t.facts}`, "");
	lines.push(`- ${t.source}: ${f?.url ?? sourceOf(p)}`);
	if (p.owner === ORG) lines.push(`- ${t.at}: [${ORG_NAME}](https://github.com/${ORG})`);
	if (f) {
		if (f.latestRelease)
			lines.push(`- ${t.label.release}: [${f.latestRelease.tag}](${f.latestRelease.url})`);
		lines.push(
			`- ${commitsLine(f, locale)}`,
			`- ${t.stars(f.stars)}`,
			`- ${t.languages}: ${f.languages.map((l) => l.name).join(", ")}`,
			`- ${t.pushed(day(f.pushedAt))}`,
		);
	}
	lines.push("");
	return lines.join("\n");
}

export function activityMarkdown(
	projects: Project[],
	gh: GithubData | null,
	locale: Locale,
): string {
	const t = getMessages(locale).activity;
	const lines = [`# ${t.title}`, "", t.lead, ""];
	if (!gh) return [...lines, t.empty, ""].join("\n");
	const sums = totals(projects, gh);
	lines.push(
		`- ${t.contributionsThisYear}: ${number(sums.thisYear, locale)}`,
		`- ${t.commits}: ${number(sums.commits, locale)}`,
		`- ${t.releases}: ${number(sums.releases, locale)}`,
		`- ${t.activeDays}: ${number(sums.activeDays, locale)}`,
		"",
		`## ${t.languages}`,
		"",
		t.languagesLead,
		"",
	);
	const percent = new Intl.NumberFormat(FORMAT[locale], {
		style: "percent",
		maximumFractionDigits: 1,
	});
	for (const { name, share } of languageShares(projects, gh))
		lines.push(`- ${name ?? t.other}: ${percent.format(share)}`);
	lines.push("", `## ${t.timeline}`, "");
	for (const { month, entries } of timeline(projects, gh)) {
		lines.push(`### ${monthName(month, locale)}`, "");
		for (const e of entries) {
			lines.push(
				e.kind === "created"
					? `- [${t.created(e.project.title)}](${twinUrl(locale, `/work/${e.project.slug}`)})`
					: `- [${t.released(e.project.title, e.count, e.latest.tag)}](${e.latest.url})`,
			);
		}
		lines.push("");
	}
	return lines.join("\n");
}

export function guestbookMarkdown(notes: PublishedNote[], locale: Locale): string {
	const t = getMessages(locale).guestbook;
	const lines = [`# ${t.title}`, "", t.lead(notes.length), ""];
	if (notes.length === 0) lines.push(t.empty, "");
	for (const n of notes) {
		const name = escapeMarkdown(n.name);
		const who = n.website ? `[${name}](${safeUrl(n.website)})` : `**${name}**`;
		lines.push(
			`- ${who} (${day(n.createdAt)}): ${escapeMarkdown(n.body.replace(/\s*\n\s*/g, " "))}`,
		);
	}
	if (notes.length) lines.push("");
	return lines.join("\n");
}

/** The form itself is for people, so its twin says what it's for and where it is. */
export function contactMarkdown(locale: Locale): string {
	const t = getMessages(locale).contact;
	const url = `${SITE_URL}${localePath(locale, "/contact")}`;
	return [`# ${t.title}`, "", t.lead, "", `${t.privacy}`, "", url, ""].join("\n");
}

export function searchMarkdown(locale: Locale): string {
	const t = getMessages(locale).search;
	const lang = locale === "en" ? "" : `&lang=${locale}`;
	return [
		`# ${t.title}`,
		"",
		t.description,
		"",
		`GET ${SITE_URL}/api/search?q={query}${lang}`,
		"",
	].join("\n");
}

/** The llms.txt index (llmstxt.org): a title, a summary, then sections of links. */
export function llmsTxt(projects: Project[]): string {
	const { home } = getMessages("en");
	return [
		"# vx",
		"",
		`> ${home.description} This is their site (${GITHUB_PROFILE}). Every page has a Markdown version at its path plus .md, in English and, under /es, in Spanish.`,
		"",
		"## Pages",
		"",
		`- [Home](${twinUrl("en", "/")}): who vx is, the projects with their GitHub figures, and vx's other public repositories`,
		`- [Activity](${twinUrl("en", "/activity")}): contributions, languages and releases`,
		`- [Guestbook](${twinUrl("en", "/guestbook")}): notes visitors have left`,
		`- [Contact](${twinUrl("en", "/contact")}): how to write to vx about a job or a contract`,
		`- [Search](${twinUrl("en", "/search")}): how to search the site`,
		"",
		"## Projects",
		"",
		...projects.map(
			(p) => `- [${p.title}](${twinUrl("en", `/work/${p.slug}`)}): ${p.text.en.description}`,
		),
		"",
		"## Español",
		"",
		`- [Inicio](${twinUrl("es", "/")}): la página principal; las demás están en las mismas direcciones con /es adelante`,
		"",
		"## API",
		"",
		`- [OpenAPI](${SITE_URL}/openapi.json): a read-only JSON API for the projects, the activity, search and the guestbook`,
		`- [MCP server card](${SITE_URL}/.well-known/mcp/server-card.json): a read-only MCP server at ${SITE_URL}/mcp`,
		`- [Agent skill](${SITE_URL}/.well-known/agent-skills/read-kthread-dev/SKILL.md): how to read this site`,
		"",
		"## Optional",
		"",
		`- [Full text](${SITE_URL}/llms-full.txt): every page above in one file`,
		`- [Sitemap](${SITE_URL}/sitemap.xml)`,
		"",
	].join("\n");
}

export function llmsFull(
	projects: Project[],
	gh: GithubData | null,
	notes: PublishedNote[],
): string {
	return [
		homeMarkdown(projects, gh, "en"),
		...projects.map((p) => projectMarkdown(p, gh, "en")),
		activityMarkdown(projects, gh, "en"),
		guestbookMarkdown(notes, "en"),
		contactMarkdown("en"),
	].join("\n---\n\n");
}

export function estimateTokens(md: string): number {
	return Math.ceil(md.length / 4);
}

/** The Link header for an HTML page: its twin, if any, then the site's discovery files. */
export function linkHeader(pathname: string): string {
	const links = [
		'</llms.txt>; rel="describedby"',
		'</sitemap.xml>; rel="sitemap"',
		'</.well-known/api-catalog>; rel="api-catalog"',
	];
	if (markdownPathFor(pathname))
		links.unshift(`<${twinPath(pathname)}>; rel="alternate"; type="text/markdown"`);
	return links.join(", ");
}
