import { describe, expect, it } from "vitest";
import {
	activityMarkdown,
	contactMarkdown,
	escapeMarkdown,
	estimateTokens,
	guestbookMarkdown,
	homeMarkdown,
	linkHeader,
	llmsFull,
	llmsTxt,
	projectMarkdown,
	searchMarkdown,
} from "@/lib/markdown";
import type { PublishedNote } from "@/lib/notes";
import { getProject, getProjects, type Project } from "@/lib/projects";
import { github } from "./helpers/github";

const all = getProjects();
const project = (slug: string) => getProject(slug) as Project;

describe("homeMarkdown", () => {
	it("says who vx is, then lists the projects in order, linking their twins", () => {
		const md = homeMarkdown(all, null, "en");
		expect(md.startsWith("# vx\n\nI build stuff\n")).toBe(true);
		const at = all.map((p) => md.indexOf(`[${p.title}](https://kthread.dev/work/${p.slug}.md)`));
		expect(at[0]).toBeGreaterThan(0);
		expect(at).toEqual(at.toSorted((a, b) => a - b));
		expect(md).toContain("[nix](https://github.com/vx9k/nix)");
		expect(md).toContain("(https://kthread.dev/contact.md)");
	});

	it("includes figures when there are some, and leaves them out when there aren't", () => {
		const md = homeMarkdown(all, github, "en");
		expect(md).toContain("184 commits by vx · 7 stars · C · Last push 2026-12-12");
		expect(md).toContain("446 of 815 commits by vx");
		expect(md).toContain("30 contributions in the last year");
		const bare = homeMarkdown(all, null, "en");
		expect(bare).not.toMatch(/stars|contributions in|commits by vx/);
	});

	it("lists the org's other repos with vx's share, without the projects it already has", () => {
		const md = homeMarkdown(all, github, "en");
		expect(md).toContain(
			"- [plop](https://github.com/apexsur/plop): A package builder. Zig, 1 star, 4 of 9 commits by vx.",
		);
		expect(md).not.toContain("- [arara](https://github.com/apexsur/arara)");
	});

	it("is in Spanish under /es", () => {
		const md = homeMarkdown(all, github, "es");
		expect(md).toContain("(https://kthread.dev/es/work/hemalith.md)");
		expect(md).toContain(project("hemalith").text.es.description);
		expect(md).not.toContain("commits by vx");
	});
});

describe("projectMarkdown", () => {
	it("has the title, description, text, picture, source and figures", () => {
		const md = projectMarkdown(project("hemalith"), github, "en");
		expect(md.startsWith("# Hemalith\n")).toBe(true);
		expect(md).toContain("> A voxel sandbox written from scratch");
		expect(md).toContain("(https://kthread.dev/art/hemalith-night.webp)");
		expect(md).toContain("- Source: https://github.com/vx9k/hemalith");
		expect(md).toContain("[v0.3.0](https://github.com/vx9k/hemalith/releases/tag/v0.3.0)");
		expect(md).toContain("- 184 commits by vx");
		expect(md).toContain("- Languages: C, GLSL");
		expect(md).toContain("- Last push 2026-12-12");
	});

	it("says whose project it is, and how much of it is vx's", () => {
		const md = projectMarkdown(project("arara"), github, "en");
		expect(md).toContain("- Part of: [apex.sur](https://github.com/apexsur)");
		expect(md).toContain("- 446 of 815 commits by vx");
	});

	it("still links the source without figures", () => {
		const md = projectMarkdown(project("wt-nix"), null, "en");
		expect(md).toContain("Source: https://github.com/vx9k/wt-nix");
		expect(md).not.toContain("commits by vx");
	});
});

describe("activityMarkdown", () => {
	it("has the totals, the languages and the timeline", () => {
		const md = activityMarkdown(all, github, "en");
		expect(md).toContain("- Contributions this year: 412");
		expect(md).toContain("- Rust: 75%");
		expect(md).toContain("### December 2026");
		expect(md).toContain(
			"- [Arara had 12 releases, up to v1.9.0](https://github.com/apexsur/arara/releases/tag/v1.9.0)",
		);
		expect(md).toContain("- [Hemalith released v0.3.0](");
		expect(md).toContain("The Hemalith repository was created");
	});

	it("says so before the first refresh", () => {
		expect(activityMarkdown(all, null, "en")).toContain("No figures from GitHub yet.");
	});
});

describe("contactMarkdown and searchMarkdown", () => {
	it("say what the page is for and where it is", () => {
		expect(contactMarkdown("es")).toContain("https://kthread.dev/es/contact");
		expect(searchMarkdown("en")).toContain("GET https://kthread.dev/api/search?q={query}\n");
		expect(searchMarkdown("es")).toContain("&lang=es");
	});

	it("never give an address", () => {
		expect(contactMarkdown("en")).not.toMatch(/@/);
	});
});

describe("guestbookMarkdown", () => {
	const note = (over: Partial<PublishedNote>): PublishedNote => ({
		id: "1",
		name: "Ana",
		website: null,
		body: "hi",
		createdAt: "2026-12-15T10:00:00.000Z",
		...over,
	});

	it("escapes Markdown in names and notes so a note can't add links or headings", () => {
		const md = guestbookMarkdown(
			[note({ name: "*Ana*", body: "# hi [x](https://evil.example) <b>`y`</b>" })],
			"en",
		);
		expect(md).toContain("\\*Ana\\*");
		expect(md).toContain("\\# hi \\[x\\]\\(https://evil.example\\) \\<b\\>\\`y\\`\\</b\\>");
		expect(md).not.toMatch(/[^\\]\[x\]/);
	});

	it("keeps a note on one list item", () => {
		const md = guestbookMarkdown([note({ body: "line one\nline two" })], "en");
		expect(md).toContain("line one line two");
	});

	it("links a website safely and dates notes", () => {
		const md = guestbookMarkdown([note({ website: "https://k.dev/a(b)" })], "en");
		expect(md).toContain("[Ana](https://k.dev/a%28b%29)");
		expect(md).toContain("2026-12-15");
	});

	it("says when there are no notes", () => {
		expect(guestbookMarkdown([], "en")).toContain("No notes yet.");
	});
});

describe("llmsTxt", () => {
	const txt = llmsTxt(getProjects());

	it("follows llmstxt.org: a title, a summary, then sections of links", () => {
		const lines = txt.split("\n");
		expect(lines[0]).toBe("# vx");
		expect(lines.find((l) => l.startsWith(">"))).toBeTruthy();
		expect(txt).toMatch(/^## /m);
		for (const line of lines.filter((l) => l.startsWith("- ")))
			expect(line).toMatch(/^- \[[^\]]+\]\(https?:\/\/[^)]+\)/);
	});

	it("points at the API, the MCP server card and the agent skill", () => {
		for (const path of [
			"/openapi.json",
			"/.well-known/mcp/server-card.json",
			"/.well-known/agent-skills/read-kthread-dev/SKILL.md",
		]) {
			expect(txt).toContain(`(https://kthread.dev${path})`);
		}
	});

	it("links every twin and the full text", () => {
		for (const path of [
			"/index.md",
			"/activity.md",
			"/guestbook.md",
			"/contact.md",
			"/search.md",
			"/es/index.md",
			...getProjects().map((p) => `/work/${p.slug}.md`),
			"/llms-full.txt",
		]) {
			expect(txt).toContain(`(https://kthread.dev${path})`);
		}
	});
});

describe("llmsFull", () => {
	it("holds every page's Markdown", () => {
		const full = llmsFull(getProjects(), github, []);
		expect(full).toContain("# vx");
		for (const p of getProjects()) expect(full).toContain(`# ${p.title}\n`);
		expect(full).toContain("# Activity");
		expect(full).toContain("# Guestbook");
	});
});

describe("helpers", () => {
	it("estimates tokens as a quarter of the characters", () => {
		expect(estimateTokens("abcde")).toBe(2);
	});

	it("escapes Markdown control characters", () => {
		expect(escapeMarkdown("a_b*c")).toBe("a\\_b\\*c");
	});

	it("builds the Link header, with the twin only where there is one", () => {
		expect(linkHeader("/")).toBe(
			'</index.md>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby", </sitemap.xml>; rel="sitemap", </.well-known/api-catalog>; rel="api-catalog"',
		);
		expect(linkHeader("/work/hemalith")).toContain('</work/hemalith.md>; rel="alternate"');
		expect(linkHeader("/es")).toContain('</es/index.md>; rel="alternate"');
		expect(linkHeader("/no-such-page")).not.toContain("alternate");
	});
});

describe("structured data", () => {
	it("describes vx and the site on the home page", async () => {
		const { homeStructuredData } = await import("@/lib/structured-data");
		const graph = homeStructuredData("en")["@graph"];
		expect(graph[0]).toMatchObject({
			"@type": "Person",
			name: "vx",
			sameAs: ["https://github.com/vx9k"],
		});
		expect(graph[1]).toMatchObject({ "@type": "WebSite", url: "https://kthread.dev/" });
	});

	it("describes a project as source code", async () => {
		const { projectStructuredData } = await import("@/lib/structured-data");
		const data = projectStructuredData(project("hemalith"), github.repos["vx9k/hemalith"], "en");
		expect(data).toMatchObject({
			"@type": "SoftwareSourceCode",
			name: "Hemalith",
			codeRepository: "https://github.com/vx9k/hemalith",
			programmingLanguage: "C",
			author: { name: "vx" },
		});
	});

	it("names vx as a contributor, not the author, of what apex.sur made", async () => {
		const { projectStructuredData } = await import("@/lib/structured-data");
		const data = projectStructuredData(project("arara"), undefined, "es");
		expect(data).toMatchObject({
			url: "https://kthread.dev/es/work/arara",
			creator: { name: "apex.sur" },
			contributor: { name: "vx" },
		});
		expect(data).not.toHaveProperty("author");
	});
});
