/** Where the version that last had its pages filled in is kept, in the GITHUB namespace. */
const KEY = "deploy:revalidated-version";

/**
 * Every build starts with a page cache of its own, rendered where neither KV nor D1 can
 * be read: no GitHub figures and no guestbook notes. This revalidates the pages once for
 * each deployed version, so they fill in with the first visit rather than the next cron.
 * The version is written down only after that worked; until then, the next check tries again.
 */
export async function revalidateAfterDeploy(
	kv: KVNamespace,
	version: string | undefined,
	revalidate: () => Promise<void>,
): Promise<"revalidated" | "current"> {
	if (!version || (await kv.get(KEY)) === version) return "current";
	await revalidate();
	await kv.put(KEY, version);
	return "revalidated";
}
