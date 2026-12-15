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

export type GithubData = {
	fetchedAt: string;
	repos: Record<string, RepoFigures>;
	contributionsThisYear: number;
};

/** The cache tag on everything that shows GitHub figures; the cron revalidates it. */
export const GITHUB_TAG = "github";
