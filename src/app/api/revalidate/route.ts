import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidateTag } from "next/cache";
import { isAuthorized } from "@/lib/auth/bearer";
import { GITHUB_TAG } from "@/lib/github/types";

/** Marks every page with GitHub figures stale; the cron calls this in-process after a write. */
export async function POST(request: Request): Promise<Response> {
	const { env } = getCloudflareContext();
	if (!isAuthorized(request, env.REVALIDATE_SECRET)) {
		return new Response("Unauthorized", { status: 401 });
	}
	// Expire at once rather than serve stale: the page and the KV read inside it are both
	// tagged, and with stale-while-revalidate the re-render would read the stale value.
	revalidateTag(GITHUB_TAG, { expire: 0 });
	return Response.json({ revalidated: GITHUB_TAG });
}
