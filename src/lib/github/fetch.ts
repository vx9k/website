import type { GithubData, RepoFigures } from "./types";

const ENDPOINT = "https://api.github.com/graphql";
const REPO_NAME = /^[A-Za-z0-9._-]{1,100}$/;

const USER_QUERY = `query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    id
    contributionsCollection(from: $from, to: $to) { contributionCalendar { totalContributions } }
  }
}`;

// One aliased field per repo, each with its own variable, so names never enter the query text.
function reposQuery(count: number): string {
	const vars = Array.from({ length: count }, (_, i) => `$n${i}: String!`).join(", ");
	const fields = Array.from(
		{ length: count },
		(_, i) => `r${i}: repository(owner: $login, name: $n${i}) {
    name stargazerCount pushedAt url
    primaryLanguage { name }
    latestRelease { tagName url }
    defaultBranchRef { target { ... on Commit { history(author: { id: $id }) { totalCount } } } }
  }`,
	).join("\n  ");
	return `query($login: String!, $id: ID!, ${vars}) {\n  ${fields}\n}`;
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
	const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
	if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join("; "));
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
 * this year, then every repo at once (commits filtered to vx's id).
 */
export async function fetchGithubData(
	token: string,
	user: "vx9k",
	repos: string[],
	fetchImpl: typeof fetch = fetch,
	now: Date = new Date(),
): Promise<GithubData> {
	for (const name of repos) {
		if (!REPO_NAME.test(name)) throw new Error(`Not a repository name: ${name}`);
	}
	const from = new Date(Date.UTC(now.getUTCFullYear(), 0, 1)).toISOString();
	const userData = await graphql<{
		user: {
			id: string;
			contributionsCollection: { contributionCalendar: { totalContributions: number } };
		};
	}>(fetchImpl, token, USER_QUERY, { login: user, from, to: now.toISOString() });

	const variables: Record<string, string> = { login: user, id: userData.user.id };
	repos.forEach((name, i) => {
		variables[`n${i}`] = name;
	});
	const repoData = await graphql<Record<string, RepoNode | null>>(
		fetchImpl,
		token,
		reposQuery(repos.length),
		variables,
	);

	const figures: Record<string, RepoFigures> = {};
	repos.forEach((name, i) => {
		const node = repoData[`r${i}`];
		if (node) figures[name] = toFigures(node);
	});
	return {
		fetchedAt: now.toISOString(),
		repos: figures,
		contributionsThisYear:
			userData.user.contributionsCollection.contributionCalendar.totalContributions,
	};
}
