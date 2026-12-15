import { unstable_cache } from "next/cache";
import { runtimeEnv } from "../env";
import { readGithubData } from "./store";
import { GITHUB_TAG, type GithubData } from "./types";

/**
 * The stored GitHub figures, cached under the `github` tag so the cron's revalidation
 * re-renders every page that shows them. None during the build (see runtimeEnv).
 */
export const getGithubData = unstable_cache(
	async (): Promise<GithubData | null> => {
		try {
			const env = await runtimeEnv();
			return env ? await readGithubData(env.GITHUB) : null;
		} catch (error) {
			console.error("Couldn't read GitHub figures from KV", error);
			return null;
		}
	},
	["github-data"],
	{ tags: [GITHUB_TAG] },
);
