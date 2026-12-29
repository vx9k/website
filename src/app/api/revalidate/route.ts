import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidateTag } from "next/cache";
import { isAuthorized } from "@/lib/auth/bearer";
import { GITHUB_TAG } from "@/lib/github/types";
import { GUESTBOOK_TAG } from "@/lib/notes";

const TAGS = [GITHUB_TAG, GUESTBOOK_TAG];

/**
 * Re-renders every cached page with data in it: the GitHub figures, and the guestbook,
 * whose relative dates would otherwise age. The daily cron calls this in-process after
 * a write, and the Worker after each deploy, to fill in what the build couldn't read.
 */
export async function POST(request: Request): Promise<Response> {
	const { env } = getCloudflareContext();
	if (!isAuthorized(request, env.REVALIDATE_SECRET)) {
		return new Response("Unauthorized", { status: 401 });
	}
	// Expire at once rather than serve stale: each page and the data read inside it are
	// both tagged, and with stale-while-revalidate the re-render would read the stale value.
	for (const tag of TAGS) revalidateTag(tag, { expire: 0 });
	return Response.json({ revalidated: TAGS });
}
