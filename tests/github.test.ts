import { afterEach, describe, expect, it, vi } from "vitest";
import { runCron } from "@/lib/cron";
import { fetchGithubData } from "@/lib/github/fetch";
import { readGithubData, writeGithubData } from "@/lib/github/store";
import { github } from "./helpers/github";
import { createTestKV } from "./helpers/kv";

const NOW = new Date("2026-12-15T06:00:00Z");
const HEMALITH = { owner: "vx9k", name: "hemalith" };
const WT_NIX = { owner: "vx9k", name: "wt-nix" };

const userResponse = {
	data: {
		user: {
			id: "U_vx",
			thisYear: { contributionCalendar: { totalContributions: 412 } },
			lastYear: {
				contributionCalendar: {
					totalContributions: 3,
					weeks: [
						{
							contributionDays: [
								{ date: "2025-12-14", contributionCount: 1 },
								{ date: "2025-12-15", contributionCount: 0 },
							],
						},
						{ contributionDays: [{ date: "2025-12-16", contributionCount: 2 }] },
					],
				},
			},
		},
	},
};
const reposResponse = {
	data: {
		r0: repo("vx9k", "hemalith", "C", 184, 184, [
			{ tagName: "v0.4.0-rc1", publishedAt: "2026-12-10T00:00:00Z", isPrerelease: true },
			{ tagName: "v0.3.0", publishedAt: "2026-12-01T00:00:00Z" },
		]),
		r1: repo("vx9k", "wt-nix", "Shell", 23, 23, []),
		org: {
			name: "apex.sur",
			url: "https://github.com/apexsur",
			repositories: {
				nodes: [
					orgRepo("hornero", "A modal code editor.", "Zig", 2, 62, 142),
					orgRepo("foxbat", "Someone else's OS.", "Python", 1, 0, 52),
					orgRepo(".github", null, null, 0, 1, 3),
					orgRepo("arara", "A terminal.", "Rust", 7, 446, 815),
				],
			},
		},
	},
};

function orgRepo(
	name: string,
	description: string | null,
	language: string | null,
	stars: number,
	mine: number,
	all: number,
) {
	return {
		name,
		description,
		stargazerCount: stars,
		url: `https://github.com/apexsur/${name}`,
		primaryLanguage: language ? { name: language } : null,
		defaultBranchRef: { target: { mine: { totalCount: mine }, all: { totalCount: all } } },
	};
}

function repo(
	owner: string,
	name: string,
	language: string,
	mine: number,
	all: number,
	releases: { tagName: string; publishedAt: string; isPrerelease?: boolean }[],
) {
	const url = `https://github.com/${owner}/${name}`;
	return {
		name,
		owner: { login: owner },
		stargazerCount: 1,
		createdAt: "2026-08-01T10:00:00Z",
		pushedAt: "2026-12-12T10:00:00Z",
		url,
		primaryLanguage: { name: language },
		languages: { edges: [{ size: 900, node: { name: language } }] },
		releases: {
			pageInfo: { hasNextPage: false, endCursor: null },
			nodes: releases.map((r) => ({
				isDraft: false,
				isPrerelease: false,
				url: `${url}/releases/tag/${r.tagName}`,
				...r,
			})),
		},
		defaultBranchRef: { target: { mine: { totalCount: mine }, all: { totalCount: all } } },
	};
}

/** A fetch that answers GitHub's GraphQL endpoint with the fixtures above. */
function fakeGithub(overrides: { status?: number; reject?: boolean } = {}) {
	const calls: { query: string; variables: Record<string, unknown>; auth: string | null }[] = [];
	const impl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
		if (overrides.reject) throw new Error("network down");
		const body = JSON.parse(String(init?.body));
		calls.push({
			query: body.query,
			variables: body.variables,
			auth: new Headers(init?.headers).get("authorization"),
		});
		if (overrides.status) return new Response("rate limited", { status: overrides.status });
		const json = body.query.includes("contributionCalendar") ? userResponse : reposResponse;
		return Response.json(json);
	});
	return { impl: impl as unknown as typeof fetch, calls };
}

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe("fetchGithubData", () => {
	it("maps stars, language, last push, release, commits and this year's contributions", async () => {
		const { impl, calls } = fakeGithub();
		const data = await fetchGithubData(
			"tok",
			"vx9k",
			{ repos: [HEMALITH, WT_NIX], org: "apexsur" },
			impl,
			NOW,
		);
		expect(data.fetchedAt).toBe(NOW.toISOString());
		expect(data.contributionsThisYear).toBe(412);
		expect(data.repos["vx9k/hemalith"]).toEqual({
			owner: "vx9k",
			name: "hemalith",
			stars: 1,
			language: "C",
			createdAt: "2026-08-01T10:00:00Z",
			pushedAt: "2026-12-12T10:00:00Z",
			commits: 184,
			totalCommits: 184,
			// The newer release candidate isn't the latest release.
			latestRelease: {
				tag: "v0.3.0",
				url: "https://github.com/vx9k/hemalith/releases/tag/v0.3.0",
				publishedAt: "2026-12-01T00:00:00Z",
			},
			languages: [{ name: "C", bytes: 900 }],
			url: "https://github.com/vx9k/hemalith",
		});
		expect(data.repos["vx9k/wt-nix"]?.latestRelease).toBeNull();
		expect(data.calendar).toEqual({ start: "2025-12-14", days: [1, 0, 2], total: 3 });
		expect(data.releases).toMatchObject([{ repo: "vx9k/hemalith", month: "2026-12", count: 2 }]);
		expect(calls[0]?.auth).toBe("Bearer tok");
		expect(calls[0]?.variables).toMatchObject({
			from: "2026-01-01T00:00:00.000Z",
			to: NOW.toISOString(),
		});
		expect(calls[1]?.variables).toMatchObject({ id: "U_vx" });
	});

	it("lists the org's repos vx has commits in, most commits first, without .github", async () => {
		const { impl, calls } = fakeGithub();
		const data = await fetchGithubData(
			"tok",
			"vx9k",
			{ repos: [HEMALITH], org: "apexsur" },
			impl,
			NOW,
		);
		expect(calls[1]?.variables).toMatchObject({ org: "apexsur" });
		expect(calls[1]?.query).not.toContain("apexsur");
		expect(data.org).toEqual({
			login: "apexsur",
			name: "apex.sur",
			url: "https://github.com/apexsur",
			repos: [
				{
					name: "arara",
					description: "A terminal.",
					language: "Rust",
					stars: 7,
					url: "https://github.com/apexsur/arara",
					commits: 446,
					totalCommits: 815,
				},
				{
					name: "hornero",
					description: "A modal code editor.",
					language: "Zig",
					stars: 2,
					url: "https://github.com/apexsur/hornero",
					commits: 62,
					totalCommits: 142,
				},
			],
		});
	});

	it("asks for no org when none is given", async () => {
		const { impl, calls } = fakeGithub();
		const data = await fetchGithubData("tok", "vx9k", { repos: [HEMALITH] }, impl, NOW);
		expect(calls[1]?.query).not.toContain("organization");
		expect(data.org).toBeNull();
	});

	it("refuses an org name that isn't a plain GitHub login", async () => {
		const { impl } = fakeGithub();
		await expect(
			fetchGithubData("tok", "vx9k", { repos: [], org: 'x"){evil}' }, impl, NOW),
		).rejects.toThrow();
	});

	it("treats a 403 rate-limit answer as a failure", async () => {
		const { impl } = fakeGithub({ status: 403 });
		await expect(
			fetchGithubData("tok", "vx9k", { repos: [HEMALITH] }, impl, NOW),
		).rejects.toThrow();
	});

	it("treats GraphQL errors in a 200 answer as a failure", async () => {
		const impl = (async () =>
			Response.json({ errors: [{ message: "bad credentials" }] })) as unknown as typeof fetch;
		await expect(fetchGithubData("tok", "vx9k", { repos: [HEMALITH] }, impl, NOW)).rejects.toThrow(
			"bad credentials",
		);
	});

	it("keeps the rest when an org or a repo was renamed or deleted", async () => {
		const logged = vi.spyOn(console, "error").mockImplementation(() => {});
		const gone = "Could not resolve to an Organization with the login of 'old-name'.";
		const answers = [
			userResponse,
			{
				data: { ...reposResponse.data, r1: null, org: null },
				errors: [
					{ type: "NOT_FOUND", path: ["org"], message: gone },
					{ type: "NOT_FOUND", path: ["r1"], message: "Could not resolve to a Repository." },
				],
			},
		];
		const impl = (async () => Response.json(answers.shift())) as unknown as typeof fetch;
		const data = await fetchGithubData(
			"tok",
			"vx9k",
			{ repos: [HEMALITH, WT_NIX], org: "old-name" },
			impl,
			NOW,
		);
		expect(Object.keys(data.repos)).toEqual(["vx9k/hemalith"]);
		expect(data.org).toBeNull();
		expect(logged).toHaveBeenCalledWith("GitHub:", gone);
	});

	it("refuses repo names that aren't plain GitHub names", async () => {
		const { impl } = fakeGithub();
		await expect(
			fetchGithubData("tok", "vx9k", { repos: [{ owner: "vx9k", name: 'x"){evil}' }] }, impl, NOW),
		).rejects.toThrow();
	});
});

describe("store", () => {
	it("round-trips the data under github:v2", async () => {
		const kv = createTestKV();
		await writeGithubData(kv, github);
		expect(kv.store.has("github:v2")).toBe(true);
		expect(await readGithubData(kv)).toEqual(github);
	});

	it("reads null when nothing is stored yet", async () => {
		expect(await readGithubData(createTestKV())).toBeNull();
	});
});

describe("runCron", () => {
	it("writes fresh data, revalidates once and reports updated", async () => {
		const { impl } = fakeGithub();
		vi.stubGlobal("fetch", impl);
		const kv = createTestKV();
		const revalidate = vi.fn(async () => {});
		const result = await runCron({ GITHUB: kv, GITHUB_TOKEN: "tok" }, revalidate);
		expect(result).toBe("updated");
		expect(revalidate).toHaveBeenCalledTimes(1);
		expect((await readGithubData(kv))?.repos["vx9k/hemalith"]?.stars).toBe(1);
		expect((await readGithubData(kv))?.org?.login).toBe("apexsur");
	});

	it("keeps the old value when the fetch fails", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const { impl } = fakeGithub({ reject: true });
		vi.stubGlobal("fetch", impl);
		const old = JSON.stringify({
			fetchedAt: "2026-12-14T06:00:00.000Z",
			repos: {},
			contributionsThisYear: 400,
		});
		const kv = createTestKV({ "github:v2": old });
		const revalidate = vi.fn(async () => {});
		expect(await runCron({ GITHUB: kv, GITHUB_TOKEN: "tok" }, revalidate)).toBe("kept");
		expect(kv.store.get("github:v2")).toBe(old);
		expect(revalidate).not.toHaveBeenCalled();
	});

	it("keeps the old value when no token is set", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const kv = createTestKV();
		expect(await runCron({ GITHUB: kv, GITHUB_TOKEN: "" }, vi.fn())).toBe("kept");
		expect(kv.store.size).toBe(0);
	});
});
