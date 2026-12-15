import { describe, expect, it } from "vitest";
import type { GithubData } from "@/lib/github/types";
import {
	escapeMarkdown,
	estimateTokens,
	guestbookMarkdown,
	homeMarkdown,
	linkHeader,
	llmsFull,
	llmsTxt,
	projectMarkdown,
} from "@/lib/markdown";
import type { PublishedNote } from "@/lib/notes";
import { getProject, getProjects, type Project } from "@/lib/projects";

const gh: GithubData = {
	fetchedAt: "2026-12-15T06:00:00.000Z",
	contributionsThisYear: 412,
	repos: {
		hemalith: {
			name: "hemalith",
			stars: 7,
			language: "C",
			pushedAt: "2026-12-12T10:00:00Z",
			commits: 184,
			latestRelease: { tag: "v0.3.0", url: "https://github.com/vx9k/hemalith/releases/tag/v0.3.0" },
			url: "https://github.com/vx9k/hemalith",
		},
	},
	org: {
		login: "poopware-laboratories",
		name: "Poopware Laboratories",
		url: "https://github.com/poopware-laboratories",
		repos: [
			{
				name: "poopterm",
				description: "💩 A terminal.",
				language: "Rust",
				stars: 7,
				url: "https://github.com/poopware-laboratories/poopterm",
				commits: 446,
				totalCommits: 815,
			},
		],
	},
};

describe("homeMarkdown", () => {
	it("lists the org's repos with vx's share of the commits", () => {
		const md = homeMarkdown(getProjects(), gh);
		expect(md).toContain(
			"## [Poopware Laboratories](https://github.com/poopware-laboratories)\n\nRepositories in the organization with commits by vx.\n\n- [poopterm](https://github.com/poopware-laboratories/poopterm): A terminal. Rust, 7 stars, 446 of 815 commits by vx.",
		);
	});

	it("leaves the org out when there is no data", () => {
		expect(homeMarkdown(getProjects(), null)).not.toContain("Poopware");
	});

	it("gives vx's line under the name", () => {
		expect(homeMarkdown(getProjects(), null).startsWith("# vx\n\nI build stuff\n")).toBe(true);
	});

	it("starts with the site's name and lists the projects in order, linking their twins", () => {
		const md = homeMarkdown(getProjects(), null);
		expect(md.startsWith("# vx\n")).toBe(true);
		const hemalith = md.indexOf("[Hemalith](https://kthread.dev/work/hemalith.md)");
		const wtNix = md.indexOf("[wt-nix](https://kthread.dev/work/wt-nix.md)");
		expect(hemalith).toBeGreaterThan(0);
		expect(wtNix).toBeGreaterThan(hemalith);
		expect(md).toContain("[nix](https://github.com/vx9k/nix)");
	});

	it("includes figures when there are some, and leaves them out when there aren't", () => {
		expect(homeMarkdown(getProjects(), gh)).toContain("7 stars");
		expect(homeMarkdown(getProjects(), gh)).toContain("412 contributions on GitHub this year");
		const bare = homeMarkdown(getProjects(), null);
		expect(bare).not.toContain("stars");
		expect(bare).not.toContain("contributions");
	});
});

describe("projectMarkdown", () => {
	it("has the title, description, write-up, source and activity", () => {
		const md = projectMarkdown(getProject("hemalith") as Project, gh);
		expect(md.startsWith("# Hemalith\n")).toBe(true);
		expect(md).toContain("A voxel sandbox written from scratch");
		expect(md).toContain("Source: https://github.com/vx9k/hemalith");
		expect(md).toContain("[v0.3.0](https://github.com/vx9k/hemalith/releases/tag/v0.3.0)");
		expect(md).toContain("184 commits by vx");
		expect(md).toContain("Last push: 2026-12-12");
	});

	it("still links the source without figures", () => {
		const md = projectMarkdown(getProject("wt-nix") as Project, null);
		expect(md).toContain("Source: https://github.com/vx9k/wt-nix");
		expect(md).not.toContain("commits");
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
		const md = guestbookMarkdown([
			note({ name: "*Ana*", body: "# hi [x](https://evil.example) <b>`y`</b>" }),
		]);
		expect(md).toContain("\\*Ana\\*");
		expect(md).toContain("\\# hi \\[x\\]\\(https://evil.example\\) \\<b\\>\\`y\\`\\</b\\>");
		expect(md).not.toMatch(/[^\\]\[x\]/);
	});

	it("keeps a note on one list item", () => {
		const md = guestbookMarkdown([note({ body: "line one\nline two" })]);
		expect(md).toContain("line one line two");
	});

	it("links a website safely and dates notes", () => {
		const md = guestbookMarkdown([note({ website: "https://k.dev/a(b)" })]);
		expect(md).toContain("[Ana](https://k.dev/a%28b%29)");
		expect(md).toContain("2026-12-15");
	});

	it("says when there are no notes", () => {
		expect(guestbookMarkdown([])).toContain("No notes yet.");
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
			"/guestbook.md",
			"/work/hemalith.md",
			"/work/wt-nix.md",
			"/llms-full.txt",
		]) {
			expect(txt).toContain(`(https://kthread.dev${path})`);
		}
	});
});

describe("llmsFull", () => {
	it("holds every page's Markdown", () => {
		const full = llmsFull(getProjects(), gh, []);
		expect(full).toContain("# vx");
		expect(full).toContain("# Hemalith");
		expect(full).toContain("# wt-nix");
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
		expect(linkHeader("/no-such-page")).not.toContain("alternate");
	});
});

describe("structured data", () => {
	it("describes vx and the site on the home page", async () => {
		const { homeStructuredData } = await import("@/lib/structured-data");
		const graph = homeStructuredData()["@graph"];
		expect(graph[0]).toMatchObject({
			"@type": "Person",
			name: "vx",
			sameAs: ["https://github.com/vx9k"],
		});
		expect(graph[1]).toMatchObject({ "@type": "WebSite", url: "https://kthread.dev" });
	});

	it("describes a project as source code", async () => {
		const { projectStructuredData } = await import("@/lib/structured-data");
		expect(
			projectStructuredData(getProject("hemalith") as Project, gh.repos.hemalith),
		).toMatchObject({
			"@type": "SoftwareSourceCode",
			name: "Hemalith",
			codeRepository: "https://github.com/vx9k/hemalith",
			programmingLanguage: "C",
		});
	});
});
