import {
	type OrgNode,
	RELEASES_QUERY,
	type ReleasePage,
	type RepoNode,
	reposQuery,
	USER_QUERY,
	type UserAnswer,
} from "./queries";
import { releaseMonths } from "./releases";
import type {
	Calendar,
	GithubData,
	OrgContributions,
	OrgRepo,
	Release,
	RepoFigures,
} from "./types";

const ENDPOINT = "https://api.github.com/graphql";
const REPO_NAME = /^[A-Za-z0-9._-]{1,100}$/;
const LOGIN = /^[A-Za-z0-9-]{1,39}$/;
// Org settings, not work: never listed.
const SKIPPED_ORG_REPOS = new Set([".github"]);

export type RepoId = { owner: string; name: string };
export const repoKey = ({ owner, name }: RepoId) => `${owner}/${name}`;

type Graphql = <T>(query: string, variables: Record<string, unknown>) => Promise<T>;

function graphqlClient(fetchImpl: typeof fetch, token: string): Graphql {
	return async <T>(query: string, variables: Record<string, unknown>) => {
		const res = await fetchImpl(ENDPOINT, {
			method: "POST",
			headers: {
				authorization: `Bearer ${token}`,
				"content-type": "application/json",
				"user-agent": "kthread.dev",
			},
			body: JSON.stringify({ query, variables }),
		});
		// GitHub answers rate limits with 403 or 429; any non-2xx is a failure.
		if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
		const json = (await res.json()) as {
			data?: T;
			errors?: { type?: string; message: string }[];
		};
		// A repo or organization that was renamed or deleted comes back as null beside the
		// rest, which is still good. Anything else that went wrong spoils the whole answer.
		const errors = json.errors ?? [];
		const broken = errors.filter((e) => e.type !== "NOT_FOUND");
		if (broken.length > 0) throw new Error(broken.map((e) => e.message).join("; "));
		for (const missing of errors) console.error("GitHub:", missing.message);
		if (!json.data) throw new Error("GitHub sent no data");
		return json.data;
	};
}

function toCalendar({ user }: UserAnswer): Calendar {
	const { totalContributions, weeks } = user.lastYear.contributionCalendar;
	const days = weeks.flatMap((w) => w.contributionDays);
	return {
		start: days[0]?.date ?? "",
		days: days.map((d) => d.contributionCount),
		total: totalContributions,
	};
}

function latestRelease({ releases }: RepoNode): Release | null {
	const node = releases.nodes.find((n) => n.publishedAt && !n.isDraft && !n.isPrerelease);
	return node?.publishedAt
		? { tag: node.tagName, url: node.url, publishedAt: node.publishedAt }
		: null;
}

function toFigures(node: RepoNode): RepoFigures {
	return {
		owner: node.owner.login,
		name: node.name,
		stars: node.stargazerCount,
		language: node.primaryLanguage?.name ?? null,
		createdAt: node.createdAt,
		pushedAt: node.pushedAt,
		commits: node.defaultBranchRef?.target.mine?.totalCount ?? 0,
		totalCommits: node.defaultBranchRef?.target.all?.totalCount ?? 0,
		latestRelease: latestRelease(node),
		languages: node.languages.edges.map((e) => ({ name: e.node.name, bytes: e.size })),
		url: node.url,
	};
}

function toOrg(login: string, node: OrgNode): OrgContributions {
	const repos: OrgRepo[] = node.repositories.nodes
		.map((r) => ({
			name: r.name,
			description: r.description,
			language: r.primaryLanguage?.name ?? null,
			stars: r.stargazerCount,
			url: r.url,
			commits: r.defaultBranchRef?.target.mine?.totalCount ?? 0,
			totalCommits: r.defaultBranchRef?.target.all?.totalCount ?? 0,
		}))
		.filter((r) => r.commits > 0 && !SKIPPED_ORG_REPOS.has(r.name))
		.sort((a, b) => b.commits - a.commits || a.name.localeCompare(b.name));
	return { login, name: node.name, url: node.url, repos };
}

/**
 * Reads everything the site shows from GitHub: vx's id, contributions this year and the
 * last year's calendar in one GraphQL call, every repo at once (commits filtered to vx's
 * id) with the repos vx has commits in from one organization in a second, and further
 * pages of releases only for a repo with more than 100 in the last year.
 */
export async function fetchGithubData(
	token: string,
	user: "vx9k",
	{ repos, org }: { repos: RepoId[]; org?: string },
	fetchImpl: typeof fetch = fetch,
	now: Date = new Date(),
): Promise<GithubData> {
	for (const { owner, name } of repos) {
		if (!LOGIN.test(owner) || !REPO_NAME.test(name))
			throw new Error(`Not a repository: ${owner}/${name}`);
	}
	if (org !== undefined && !LOGIN.test(org)) throw new Error(`Not an organization: ${org}`);
	const graphql = graphqlClient(fetchImpl, token);

	const from = new Date(Date.UTC(now.getUTCFullYear(), 0, 1)).toISOString();
	const answer = await graphql<UserAnswer>(USER_QUERY, {
		login: user,
		from,
		to: now.toISOString(),
	});

	const variables: Record<string, string> = { id: answer.user.id };
	if (org) variables.org = org;
	repos.forEach(({ owner, name }, i) => {
		variables[`o${i}`] = owner;
		variables[`n${i}`] = name;
	});
	const repoData = await graphql<Record<string, RepoNode | null> & { org?: OrgNode | null }>(
		reposQuery(repos.length, Boolean(org)),
		variables,
	);

	// Whole months only: the year starts on the first of the month, a year ago.
	const since = new Date(
		Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth() + 1, 1),
	).toISOString();
	const figures: Record<string, RepoFigures> = {};
	const releases: GithubData["releases"] = [];
	for (const [i, id] of repos.entries()) {
		const node = repoData[`r${i}`] as RepoNode | null | undefined;
		if (!node) continue;
		figures[repoKey(id)] = toFigures(node);
		const months = await releaseMonths(repoKey(id), node.releases, since, async (after) => {
			const next = await graphql<{ repository: { releases: ReleasePage } }>(RELEASES_QUERY, {
				...id,
				after,
			});
			return next.repository.releases;
		});
		releases.push(...months);
	}
	return {
		fetchedAt: now.toISOString(),
		repos: figures,
		contributionsThisYear: answer.user.thisYear.contributionCalendar.totalContributions,
		calendar: toCalendar(answer),
		releases: releases.sort(
			(a, b) =>
				b.month.localeCompare(a.month) || b.latest.publishedAt.localeCompare(a.latest.publishedAt),
		),
		org: org && repoData.org ? toOrg(org, repoData.org) : null,
	};
}
