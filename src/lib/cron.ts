import { fetchGithubData } from "./github/fetch";
import { writeGithubData } from "./github/store";
import { ALSO_PUBLIC, getProjects, ORG } from "./projects";

type CronEnv = { GITHUB: KVNamespace; GITHUB_TOKEN: string };

/**
 * The daily job: fetch fresh figures, store them, then revalidate the pages that
 * show them. On any failure the last good value stays and the error goes to the logs.
 */
export async function runCron(
	env: CronEnv,
	revalidate: () => Promise<void>,
): Promise<"updated" | "kept"> {
	if (!env.GITHUB_TOKEN) {
		console.error("cron: GITHUB_TOKEN is not set; keeping the stored figures");
		return "kept";
	}
	const repos = [...getProjects().map((p) => p.repo), ...ALSO_PUBLIC];
	try {
		const data = await fetchGithubData(env.GITHUB_TOKEN, "vx9k", { repos, org: ORG });
		await writeGithubData(env.GITHUB, data);
	} catch (error) {
		console.error("cron: GitHub fetch failed; keeping the stored figures", error);
		return "kept";
	}
	await revalidate();
	return "updated";
}
