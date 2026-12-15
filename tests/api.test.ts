import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contributionsJson, guestbookJson, projectJson } from "@/lib/api";
import type { GithubData } from "@/lib/github/types";
import { insertNote, listPublished, setStatus } from "@/lib/notes";
import { getProject, type Project } from "@/lib/projects";
import { createTestD1 } from "./helpers/d1";

const hemalith = getProject("hemalith") as Project;
const figures = {
	name: "hemalith",
	stars: 7,
	language: "C",
	pushedAt: "2026-12-12T10:00:00Z",
	commits: 184,
	latestRelease: null,
	url: "https://github.com/vx9k/hemalith",
};
const gh: GithubData = {
	fetchedAt: "2026-12-15T06:00:00.000Z",
	contributionsThisYear: 1,
	repos: { hemalith: figures },
};
const json = (path: string) => JSON.parse(readFileSync(path, "utf8"));

describe("projectJson", () => {
	it("describes a project with its figures", () => {
		expect(projectJson(hemalith, gh)).toEqual({
			slug: "hemalith",
			title: "Hemalith",
			description: hemalith.description,
			url: "https://kthread.dev/work/hemalith",
			repo: "https://github.com/vx9k/hemalith",
			markdown_url: "https://kthread.dev/work/hemalith.md",
			figures,
		});
	});

	it("gives null figures when there are none", () => {
		expect(projectJson(hemalith, null).figures).toBeNull();
	});
});

describe("contributionsJson", () => {
	it("gives the org and its repos with vx's commits, emoji dropped", () => {
		const repo = {
			name: "poopterm",
			description: "💩 A terminal.",
			language: "Rust",
			stars: 7,
			url: "https://github.com/poopware-laboratories/poopterm",
			commits: 446,
			totalCommits: 815,
		};
		const org = {
			login: "poopware-laboratories",
			name: "Poopware Laboratories",
			url: "https://github.com/poopware-laboratories",
			repos: [repo],
		};
		expect(contributionsJson({ ...gh, org })).toEqual({
			org: {
				login: "poopware-laboratories",
				name: "Poopware Laboratories",
				url: "https://github.com/poopware-laboratories",
			},
			repos: [
				{
					name: "poopterm",
					description: "A terminal.",
					language: "Rust",
					stars: 7,
					url: "https://github.com/poopware-laboratories/poopterm",
					commits: 446,
					total_commits: 815,
				},
			],
		});
	});

	it("gives no org before the first refresh", () => {
		expect(contributionsJson(null)).toEqual({ org: null, repos: [] });
	});
});

describe("guestbookJson", () => {
	it("holds only published notes, without reasons or originals", async () => {
		const db = createTestD1();
		const note = { name: "Ana", website: null };
		await insertNote(
			db,
			{ ...note, body: "shown", status: "published", reason: null },
			new Date("2026-12-14T00:00:00Z"),
		);
		await insertNote(
			db,
			{ ...note, body: "held", original: "held!", status: "held", reason: "links" },
			new Date(),
		);
		const gone = await insertNote(
			db,
			{ ...note, body: "gone", status: "published", reason: null },
			new Date(),
		);
		await setStatus(db, gone, "deleted");

		const out = guestbookJson(await listPublished(db));
		expect(out).toEqual({
			notes: [
				{ name: "Ana", website: null, body: "shown", created_at: "2026-12-14T00:00:00.000Z" },
			],
		});
		expect(JSON.stringify(out)).not.toMatch(/reason|original|held/);
	});
});

describe("discovery files", () => {
	it("openapi.json declares the three read-only paths", () => {
		const spec = json("public/openapi.json");
		expect(spec.openapi).toMatch(/^3\.1\./);
		expect(Object.keys(spec.paths).sort()).toEqual([
			"/api/contributions",
			"/api/guestbook",
			"/api/projects",
			"/api/projects/{slug}",
		]);
		for (const item of Object.values(spec.paths) as Record<string, unknown>[]) {
			expect(Object.keys(item)).toEqual(["get"]);
		}
	});

	it("api-catalog is an RFC 9727 linkset pointing at /openapi.json", () => {
		const catalog = json("public/.well-known/api-catalog");
		expect(Array.isArray(catalog.linkset)).toBe(true);
		const [entry] = catalog.linkset;
		expect(entry.anchor).toBe("https://kthread.dev/api");
		expect(entry["service-desc"][0].href).toBe("https://kthread.dev/openapi.json");
	});

	it("the MCP server card names the server and its endpoint", () => {
		const card = json("public/.well-known/mcp/server-card.json");
		expect(card.serverInfo.name).toBe("kthread-dev");
		expect(card.transport).toEqual({
			type: "streamable-http",
			endpoint: "https://kthread.dev/mcp",
		});
		expect(card.tools.map((t: { name: string }) => t.name)).toEqual([
			"list_projects",
			"get_project",
			"read_guestbook",
			"list_contributions",
		]);
	});

	it("the agent skills index matches its SKILL.md byte for byte", () => {
		const index = json("public/.well-known/agent-skills/index.json");
		expect(index.$schema).toBe("https://schemas.agentskills.io/discovery/0.2.0/schema.json");
		const [skill] = index.skills;
		expect(skill).toMatchObject({ name: "read-kthread-dev", type: "skill-md" });
		const file = readFileSync(`public${skill.url}`);
		expect(skill.digest).toBe(`sha256:${createHash("sha256").update(file).digest("hex")}`);
		const frontMatter = file.toString("utf8").split("---")[1] ?? "";
		expect(frontMatter).toContain("name: read-kthread-dev");
		expect(frontMatter).toContain(`description: ${skill.description}`);
	});
});
