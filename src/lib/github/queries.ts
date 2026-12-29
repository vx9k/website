export const USER_QUERY = `query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    id
    thisYear: contributionsCollection(from: $from, to: $to) { contributionCalendar { totalContributions } }
    lastYear: contributionsCollection {
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
    }
  }
}`;

const RELEASES = `pageInfo { hasNextPage endCursor }
      nodes { tagName url publishedAt isDraft isPrerelease }`;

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

/** One aliased field per repo, each with its own variables, so names never enter the query text. */
export function reposQuery(count: number, withOrg: boolean): string {
	const indexes = Array.from({ length: count }, (_, i) => i);
	const vars = [
		...indexes.map((i) => `$o${i}: String!, $n${i}: String!`),
		...(withOrg ? ["$org: String!"] : []),
	]
		.map((v) => `, ${v}`)
		.join("");
	const fields = indexes.map(
		(i) => `r${i}: repository(owner: $o${i}, name: $n${i}) {
    name stargazerCount createdAt pushedAt url
    owner { login }
    primaryLanguage { name }
    languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } }
    releases(first: 100, orderBy: { field: CREATED_AT, direction: DESC }) {
      ${RELEASES}
    }
    defaultBranchRef { target { ... on Commit { mine: history(author: { id: $id }) { totalCount } all: history { totalCount } } } }
  }`,
	);
	if (withOrg) fields.push(ORG_FIELD);
	return `query($id: ID!${vars}) {\n  ${fields.join("\n  ")}\n}`;
}

export const RELEASES_QUERY = `query($owner: String!, $name: String!, $after: String!) {
  repository(owner: $owner, name: $name) {
    releases(first: 100, after: $after, orderBy: { field: CREATED_AT, direction: DESC }) {
      ${RELEASES}
    }
  }
}`;

type Count = { totalCount: number };
type History = { target: { mine?: Count; all?: Count } } | null;

export type ReleaseNode = {
	tagName: string;
	url: string;
	publishedAt: string | null;
	isDraft: boolean;
	isPrerelease: boolean;
};
export type ReleasePage = {
	pageInfo: { hasNextPage: boolean; endCursor: string | null };
	nodes: ReleaseNode[];
};

export type UserAnswer = {
	user: {
		id: string;
		thisYear: { contributionCalendar: { totalContributions: number } };
		lastYear: {
			contributionCalendar: {
				totalContributions: number;
				weeks: { contributionDays: { date: string; contributionCount: number }[] }[];
			};
		};
	};
};

export type RepoNode = {
	name: string;
	owner: { login: string };
	stargazerCount: number;
	createdAt: string;
	pushedAt: string;
	url: string;
	primaryLanguage: { name: string } | null;
	languages: { edges: { size: number; node: { name: string } }[] };
	releases: ReleasePage;
	defaultBranchRef: History;
};

export type OrgNode = {
	name: string;
	url: string;
	repositories: {
		nodes: {
			name: string;
			description: string | null;
			stargazerCount: number;
			url: string;
			primaryLanguage: { name: string } | null;
			defaultBranchRef: History;
		}[];
	};
};
