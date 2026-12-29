import type { GithubData, OrgContributions, OrgRepo, RepoFigures } from "./types";

const ENDPOINT = "https://api.github.com/graphql";
const REPO_NAME = /^[A-Za-z0-9._-]{1,100}$/;
const LOGIN = /^[A-Za-z0-9-]{1,39}$/;
// Org settings, not work: never listed.
const SKIPPED_ORG_REPOS = new Set([".github"]);

// The org's public repos, each with vx's commits and all commits on the default branch.
const ORG_FIELD = `org: organization(login: $org) {
    name url
    repositories(first: 100, privacy: PUBLIC, isFork: false, orderBy: { field: PUSHED_AT, direction: DESC }) {
      nodes {
        name description stargazerCount url
        primaryLanguage { name }
        defaultBranchRef { target { ... on Commit { mine: history(author: { id: $id }) { totalCount } all: history { totalCount } } } }
      }
    }
  }`;

const USER_QUERY = `query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    id
    contributionsCollection(from: $from, to: $to) { contributionCalendar { totalContributions } }
  }
}`;

// One aliased field per repo, each with its own variable, so names never enter the query text.
function reposQuery(count: number, withOrg: boolean): string {
	const vars = [
		...Array.from({ length: count }, (_, i) => `$n${i}: String!`),
		...(withOrg ? ["$org: String!"] : []),
	]
		.map((v) => `, ${v}`)
		.join("");
	const fields = Array.from(
		{ length: count },
		(_, i) => `r${i}: repository(owner: $login, name: $n${i}) {
    name stargazerCount pushedAt url
    primaryLanguage { name }
    latestRelease { tagName url }
    defaultBranchRef { target { ... on Commit { history(author: { id: $id }) { totalCount } } } }
  }`,
	);
	if (withOrg) fields.push(ORG_FIELD);
	return `query($login: String!, $id: ID!${vars}) {\n  ${fields.join("\n  ")}\n}`;
}

type OrgNode = {
	name: string;
	url: string;
	repositories: {
		nodes: {
			name: string;
			description: string | null;
			stargazerCount: number;
			url: string;
			primaryLanguage: { name: string } | null;
			defaultBranchRef: {
				target: { mine?: { totalCount: number }; all?: { totalCount: number } };
			} | null;
		}[];
	};
};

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

type RepoNode = {
	name: string;
	stargazerCount: number;
	pushedAt: string;
	url: string;
	primaryLanguage: { name: string } | null;
	latestRelease: { tagName: string; url: string } | null;
	defaultBranchRef: { target: { history?: { totalCount: number } } } | null;
};

async function graphql<T>(
	fetchImpl: typeof fetch,
	token: string,
	query: string,
	variables: Record<string, unknown>,
): Promise<T> {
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
	// A repo or organization that was renamed or deleted comes back as null beside the rest,
	// which is still good. Anything else that went wrong spoils the whole answer.
	const errors = json.errors ?? [];
	const broken = errors.filter((e) => e.type !== "NOT_FOUND");
	if (broken.length > 0) throw new Error(broken.map((e) => e.message).join("; "));
	for (const missing of errors) console.error("GitHub:", missing.message);
	if (!json.data) throw new Error("GitHub sent no data");
	return json.data;
}

function toFigures(node: RepoNode): RepoFigures {
	return {
		name: node.name,
		stars: node.stargazerCount,
		language: node.primaryLanguage?.name ?? null,
		pushedAt: node.pushedAt,
		commits: node.defaultBranchRef?.target.history?.totalCount ?? 0,
		latestRelease: node.latestRelease
			? { tag: node.latestRelease.tagName, url: node.latestRelease.url }
			: null,
		url: node.url,
	};
}

/**
 * Reads the figures the site shows, in two GraphQL calls: vx's id and contributions
 * this year, then every repo at once (commits filtered to vx's id), with the repos vx
 * has commits in from one organization.
 */
export async function fetchGithubData(
	token: string,
	user: "vx9k",
	{ repos, org }: { repos: string[]; org?: string },
	fetchImpl: typeof fetch = fetch,
	now: Date = new Date(),
): Promise<GithubData> {
	for (const name of repos) {
		if (!REPO_NAME.test(name)) throw new Error(`Not a repository name: ${name}`);
	}
	if (org !== undefined && !LOGIN.test(org)) throw new Error(`Not an organization: ${org}`);
	const from = new Date(Date.UTC(now.getUTCFullYear(), 0, 1)).toISOString();
	const userData = await graphql<{
		user: {
			id: string;
			contributionsCollection: { contributionCalendar: { totalContributions: number } };
		};
	}>(fetchImpl, token, USER_QUERY, { login: user, from, to: now.toISOString() });

	const variables: Record<string, string> = { login: user, id: userData.user.id };
	if (org) variables.org = org;
	repos.forEach((name, i) => {
		variables[`n${i}`] = name;
	});
	const repoData = await graphql<Record<string, RepoNode | null> & { org?: OrgNode | null }>(
		fetchImpl,
		token,
		reposQuery(repos.length, Boolean(org)),
		variables,
	);

	const figures: Record<string, RepoFigures> = {};
	repos.forEach((name, i) => {
		const node = repoData[`r${i}`] as RepoNode | null | undefined;
		if (node) figures[name] = toFigures(node);
	});
	return {
		fetchedAt: now.toISOString(),
		repos: figures,
		contributionsThisYear:
			userData.user.contributionsCollection.contributionCalendar.totalContributions,
		org: org && repoData.org ? toOrg(org, repoData.org) : null,
	};
}
