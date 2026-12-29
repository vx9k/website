import { fetchGithubData } from "./github/fetch";
import { writeGithubData } from "./github/store";
import { getProjects, ORG } from "./projects";

type CronEnv = { GITHUB: KVNamespace; GITHUB_TOKEN: string };

/**
 * Fetches fresh figures, stores them, then revalidates the pages that show them. The
 * daily cron runs it, and so does the Live object after something happened on GitHub. On
 * any failure the last good value stays and the error goes to the logs.
 */
export async function runCron(
	env: CronEnv,
	revalidate: () => Promise<void>,
): Promise<"updated" | "kept"> {
	if (!env.GITHUB_TOKEN) {
		console.error("GitHub: GITHUB_TOKEN is not set; keeping the stored figures");
		return "kept";
	}
	const repos = getProjects().map((p) => ({ owner: p.owner, name: p.repo }));
	try {
		const data = await fetchGithubData(env.GITHUB_TOKEN, "vx9k", { repos, org: ORG });
		await writeGithubData(env.GITHUB, data);
	} catch (error) {
		console.error("GitHub: the fetch failed; keeping the stored figures", error);
		return "kept";
	}
	await revalidate();
	return "updated";
}
