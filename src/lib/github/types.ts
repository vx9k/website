export type Release = { tag: string; url: string; publishedAt: string };

/** A language and how much of a repo is written in it, in bytes. */
export type Language = { name: string; bytes: number };

export type RepoFigures = {
	owner: string;
	name: string;
	stars: number;
	language: string | null;
	createdAt: string;
	pushedAt: string;
	/** Commits by vx on the default branch. */
	commits: number;
	/** Every commit on the default branch. */
	totalCommits: number;
	latestRelease: Release | null;
	/** Largest first. */
	languages: Language[];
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

/** vx's contributions for each day of the last year, oldest first. */
export type Calendar = { start: string; days: number[]; total: number };

/**
 * One repo's releases in one month. Arara releases every green commit, so single
 * releases would bury everything else.
 */
export type ReleaseMonth = {
	/** `owner/name` */
	repo: string;
	/** `2026-12` */
	month: string;
	count: number;
	latest: Release;
};

export type GithubData = {
	fetchedAt: string;
	/** Keyed by `owner/name`. */
	repos: Record<string, RepoFigures>;
	contributionsThisYear: number;
	calendar: Calendar;
	/** Newest month first. */
	releases: ReleaseMonth[];
	org: OrgContributions | null;
};

/** The cache tag on everything that shows GitHub figures; each refresh revalidates it. */
export const GITHUB_TAG = "github";
