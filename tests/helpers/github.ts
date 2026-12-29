import type { GithubData, RepoFigures } from "@/lib/github/types";

/** Figures for one repo, with whatever a test cares about on top. */
export const figures = (over: Partial<RepoFigures> = {}): RepoFigures => ({
	owner: "vx9k",
	name: "hemalith",
	stars: 7,
	language: "C",
	createdAt: "2026-08-01T10:00:00Z",
	pushedAt: "2026-12-12T10:00:00Z",
	commits: 184,
	totalCommits: 184,
	latestRelease: {
		tag: "v0.3.0",
		url: "https://github.com/vx9k/hemalith/releases/tag/v0.3.0",
		publishedAt: "2026-12-01T10:00:00Z",
	},
	languages: [
		{ name: "C", bytes: 900 },
		{ name: "GLSL", bytes: 100 },
	],
	url: "https://github.com/vx9k/hemalith",
	...over,
});

const arara = figures({
	owner: "apexsur",
	name: "arara",
	language: "Rust",
	createdAt: "2026-05-01T10:00:00Z",
	commits: 446,
	totalCommits: 815,
	latestRelease: {
		tag: "v1.9.0",
		url: "https://github.com/apexsur/arara/releases/tag/v1.9.0",
		publishedAt: "2026-12-14T10:00:00Z",
	},
	languages: [{ name: "Rust", bytes: 3000 }],
	url: "https://github.com/apexsur/arara",
});

/** What the store holds after a refresh, in small. */
export const github: GithubData = {
	fetchedAt: "2026-12-15T06:00:00.000Z",
	contributionsThisYear: 412,
	// 60 days from the middle of October: one contribution on every second day.
	calendar: { start: "2026-10-17", days: Array.from({ length: 60 }, (_, i) => i % 2), total: 30 },
	repos: { "vx9k/hemalith": figures(), "apexsur/arara": arara },
	releases: [
		{
			repo: "apexsur/arara",
			month: "2026-12",
			count: 12,
			latest: arara.latestRelease as NonNullable<RepoFigures["latestRelease"]>,
		},
		{
			repo: "vx9k/hemalith",
			month: "2026-12",
			count: 1,
			latest: figures().latestRelease as NonNullable<RepoFigures["latestRelease"]>,
		},
	],
	org: {
		login: "apexsur",
		name: "apex.sur",
		url: "https://github.com/apexsur",
		repos: [
			{
				name: "arara",
				description: "🦜 A terminal.",
				language: "Rust",
				stars: 7,
				url: "https://github.com/apexsur/arara",
				commits: 446,
				totalCommits: 815,
			},
			{
				name: "plop",
				description: "🚽 A package builder",
				language: "Zig",
				stars: 1,
				url: "https://github.com/apexsur/plop",
				commits: 4,
				totalCommits: 9,
			},
		],
	},
};
