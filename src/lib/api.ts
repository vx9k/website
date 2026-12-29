import { languageShares, monthTotals } from "./activity";
import { withoutEmoji } from "./format";
import type { GithubData, Release, RepoFigures } from "./github/types";
import type { PublishedNote } from "./notes";
import { type Project, repoOf, sourceOf } from "./projects";
import { SITE_URL } from "./site";

export type ApiProject = {
	slug: string;
	title: string;
	description: string;
	url: string;
	repo: string;
	markdown_url: string;
	figures: RepoFigures | null;
};

export type ApiContributions = {
	org: { login: string; name: string; url: string } | null;
	repos: {
		name: string;
		description: string | null;
		language: string | null;
		stars: number;
		url: string;
		commits: number;
		total_commits: number;
	}[];
};

export type ApiGuestbook = {
	notes: { name: string; website: string | null; body: string; created_at: string }[];
};

export function projectJson(p: Project, gh: GithubData | null): ApiProject {
	const figures = gh?.repos[repoOf(p)] ?? null;
	return {
		slug: p.slug,
		title: p.title,
		description: p.text.en.description,
		url: `${SITE_URL}/work/${p.slug}`,
		repo: figures?.url ?? sourceOf(p),
		markdown_url: `${SITE_URL}/work/${p.slug}.md`,
		figures,
	};
}

export type ApiActivity = {
	fetched_at: string | null;
	contributions_this_year: number;
	contributions_last_year: number;
	months: { month: string; count: number }[];
	languages: { name: string; share: number }[];
	releases: { repo: string; month: string; count: number; latest: Release }[];
};

/** Contributions, languages and releases; empty until the first refresh. */
export function activityJson(projects: Project[], gh: GithubData | null): ApiActivity {
	return {
		fetched_at: gh?.fetchedAt ?? null,
		contributions_this_year: gh?.contributionsThisYear ?? 0,
		contributions_last_year: gh?.calendar.total ?? 0,
		months: gh ? monthTotals(gh.calendar) : [],
		languages: gh
			? languageShares(projects, gh).map(({ name, share }) => ({
					name: name ?? "Other",
					share: Math.round(share * 10_000) / 10_000,
				}))
			: [],
		releases: gh?.releases ?? [],
	};
}

/** The organization's repos with commits by vx; empty until the first refresh. */
export function contributionsJson(gh: GithubData | null): ApiContributions {
	const org = gh?.org;
	if (!org) return { org: null, repos: [] };
	return {
		org: { login: org.login, name: org.name, url: org.url },
		repos: org.repos.map((r) => ({
			name: r.name,
			description: r.description ? withoutEmoji(r.description) : null,
			language: r.language,
			stars: r.stars,
			url: r.url,
			commits: r.commits,
			total_commits: r.totalCommits,
		})),
	};
}

/** Published notes only, field by field, so nothing about moderation can leak. */
export function guestbookJson(notes: PublishedNote[]): ApiGuestbook {
	return {
		notes: notes.map((n) => ({
			name: n.name,
			website: n.website,
			body: n.body,
			created_at: n.createdAt,
		})),
	};
}

/** Read-only, open to any origin, cacheable for five minutes. */
export function apiResponse(body: unknown, status = 200): Response {
	return Response.json(body, {
		status,
		headers: { "access-control-allow-origin": "*", "cache-control": "public, max-age=300" },
	});
}
