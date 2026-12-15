import { commitShare, withoutEmoji } from "./format";
import type { GithubData, OrgContributions, RepoFigures } from "./github/types";
import { markdownPathFor } from "./negotiate";
import type { PublishedNote } from "./notes";
import { ALSO_PUBLIC, type Project } from "./projects";
import { GITHUB_PROFILE, HOME_LINE, SITE_URL } from "./site";

// Twins are built from the same data as the pages; nothing here is written by hand
// beyond headings and labels.

const day = (iso: string) => iso.slice(0, 10);
const twinUrl = (path: string) => `${SITE_URL}${path === "/" ? "/index" : path}.md`;
const plural = (n: number, one: string, many: string) =>
	`${n.toLocaleString("en")} ${n === 1 ? one : many}`;

/** Backslash-escapes Markdown's control characters, for text that came from visitors. */
export function escapeMarkdown(text: string): string {
	// Visitor text always follows a list marker, so line-start syntax (1., -, +) is inert.
	return text.replace(/[\\`*_{}[\]()#|<>~!]/g, "\\$&");
}

// Parentheses would end a Markdown link target early.
const safeUrl = (url: string) =>
	url.replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\s/g, "%20");

function figuresLine(f: RepoFigures): string {
	const parts = [plural(f.stars, "star", "stars")];
	if (f.language) parts.push(f.language);
	parts.push(`last push ${day(f.pushedAt)}`);
	return parts.join(" · ");
}

function orgMarkdown(org: OrgContributions): string[] {
	const lines = [
		`## [${escapeMarkdown(org.name)}](${org.url})`,
		"",
		"Repositories in the organization with commits by vx.",
		"",
	];
	for (const r of org.repos) {
		const description = r.description ? withoutEmoji(r.description) : "";
		const sentence = description && !/[.!?]$/.test(description) ? `${description}.` : description;
		const facts = [
			r.language,
			plural(r.stars, "star", "stars"),
			`${commitShare(r.commits, r.totalCommits)} by vx`,
		]
			.filter(Boolean)
			.join(", ");
		lines.push(
			`- [${escapeMarkdown(r.name)}](${r.url}): ${sentence ? `${escapeMarkdown(sentence)} ` : ""}${facts}.`,
		);
	}
	return lines;
}

export function homeMarkdown(projects: Project[], gh: GithubData | null): string {
	const lines = ["# vx", "", escapeMarkdown(HOME_LINE), "", "## Work", ""];
	for (const p of projects) {
		lines.push(`### [${p.title}](${twinUrl(`/work/${p.slug}`)})`, "", p.description, "");
		const f = gh?.repos[p.repo];
		if (f) lines.push(figuresLine(f), "");
		lines.push(`Source: ${f?.url ?? `${GITHUB_PROFILE}/${p.repo}`}`, "");
	}
	lines.push("## Also public", "");
	for (const repo of ALSO_PUBLIC) lines.push(`- [${repo}](${GITHUB_PROFILE}/${repo})`);
	lines.push("");
	if (gh)
		lines.push(
			`${plural(gh.contributionsThisYear, "contribution", "contributions")} on GitHub this year.`,
			"",
		);
	if (gh?.org?.repos.length) lines.push(...orgMarkdown(gh.org), "");
	lines.push(
		"## Elsewhere",
		"",
		`- [Guestbook](${twinUrl("/guestbook")})`,
		`- [GitHub](${GITHUB_PROFILE})`,
		"",
	);
	return lines.join("\n");
}

export function projectMarkdown(p: Project, gh: GithubData | null): string {
	const f = gh?.repos[p.repo];
	const lines = [`# ${p.title}`, "", `> ${p.description}`, ""];
	if (p.tags.length) lines.push(`Tags: ${p.tags.join(", ")}`, "");
	lines.push(
		p.bodyMarkdown,
		"",
		"## Links",
		"",
		`- Source: ${f?.url ?? `${GITHUB_PROFILE}/${p.repo}`}`,
	);
	if (f?.latestRelease)
		lines.push(`- Latest release: [${f.latestRelease.tag}](${f.latestRelease.url})`);
	lines.push("");
	if (f) {
		lines.push(
			"## Activity",
			"",
			`- ${plural(f.stars, "star", "stars")}`,
			...(f.language ? [`- Language: ${f.language}`] : []),
			`- ${plural(f.commits, "commit", "commits")} by vx`,
			`- Last push: ${day(f.pushedAt)}`,
			"",
		);
	}
	if (p.screenshots.length) {
		lines.push("## Screenshots", "");
		for (const s of p.screenshots) lines.push(`- ![${escapeMarkdown(s.alt)}](${SITE_URL}${s.src})`);
		lines.push("");
	}
	return lines.join("\n");
}

export function guestbookMarkdown(notes: PublishedNote[]): string {
	const lines = ["# Guestbook", "", `Notes left for vx on ${SITE_URL}. Newest first.`, ""];
	if (notes.length === 0) lines.push("No notes yet.", "");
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

/** The llms.txt index (llmstxt.org): a title, a summary, then sections of links. */
export function llmsTxt(projects: Project[]): string {
	return [
		"# vx",
		"",
		`> The personal site of vx (${GITHUB_PROFILE}): their public projects with figures from GitHub, and a guestbook. Every page has a Markdown version at its path plus .md.`,
		"",
		"## Pages",
		"",
		`- [Home](${twinUrl("/")}): the projects, their GitHub figures and vx's other public repositories`,
		`- [Guestbook](${twinUrl("/guestbook")}): notes visitors have left`,
		"",
		"## Projects",
		"",
		...projects.map((p) => `- [${p.title}](${twinUrl(`/work/${p.slug}`)}): ${p.description}`),
		"",
		"## API",
		"",
		`- [OpenAPI](${SITE_URL}/openapi.json): a read-only JSON API for the projects and the guestbook`,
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
		homeMarkdown(projects, gh),
		...projects.map((p) => projectMarkdown(p, gh)),
		guestbookMarkdown(notes),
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
	if (markdownPathFor(pathname)) {
		links.unshift(
			`<${pathname === "/" ? "/index" : pathname}.md>; rel="alternate"; type="text/markdown"`,
		);
	}
	return links.join(", ");
}
