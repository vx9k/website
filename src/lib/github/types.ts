export type RepoFigures = {
	name: string;
	stars: number;
	language: string | null;
	pushedAt: string;
	/** Commits by vx on the default branch. */
	commits: number;
	latestRelease: { tag: string; url: string } | null;
	url: string;
};

/** A repo in an organization vx belongs to, with vx's share of its commits. */
export type OrgRepo = {
	name: string;
	description: string | null;
	language: string | null;
	stars: number;
	url: string;
	/** Commits by vx on the default branch. */
	commits: number;
	/** Every commit on the default branch. */
	totalCommits: number;
};

export type OrgContributions = {
	login: string;
	name: string;
	url: string;
	/** Public, non-fork repos where vx has commits, most commits first. */
	repos: OrgRepo[];
};

export type GithubData = {
	fetchedAt: string;
	repos: Record<string, RepoFigures>;
	contributionsThisYear: number;
	/** Absent in data stored before the org list existed. */
	org?: OrgContributions | null;
};

/** The cache tag on everything that shows GitHub figures; the cron revalidates it. */
export const GITHUB_TAG = "github";
