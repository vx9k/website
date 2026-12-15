import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { unstable_cache } from "next/cache";
import { readGithubData } from "./store";
import { GITHUB_TAG, type GithubData } from "./types";

/**
 * The stored GitHub figures, cached under the `github` tag so the cron's revalidation
 * re-renders every page that shows them. During `next build` there are no bindings, so
 * pages are prerendered without figures and fill in on the first revalidation.
 */
export const getGithubData = unstable_cache(
	async (): Promise<GithubData | null> => {
		if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return null;
		try {
			const { env } = await getCloudflareContext({ async: true });
			return await readGithubData(env.GITHUB);
		} catch (error) {
			console.error("Couldn't read GitHub figures from KV", error);
			return null;
		}
	},
	["github-data"],
	{ tags: [GITHUB_TAG] },
);
