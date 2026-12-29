import type { ReleaseNode, ReleasePage } from "./queries";
import type { Release, ReleaseMonth } from "./types";

// A year of Arara at its usual pace; past this the oldest month is left out.
const MAX_PAGES = 10;

const published = (nodes: ReleaseNode[]): Release[] =>
	nodes.flatMap((n) =>
		n.publishedAt && !n.isDraft ? [{ tag: n.tagName, url: n.url, publishedAt: n.publishedAt }] : [],
	);

/**
 * Counts a repo's releases by month since `since`, reading further pages as needed.
 * When there are more than it reads, the oldest month it saw is dropped, because its
 * count would be too low.
 */
export async function releaseMonths(
	repo: string,
	first: ReleasePage,
	since: string,
	nextPage: (after: string) => Promise<ReleasePage>,
): Promise<ReleaseMonth[]> {
	const releases = published(first.nodes);
	let page = first;
	let pages = 1;
	const reachesBack = () => (releases.at(-1)?.publishedAt ?? "") < since;
	while (page.pageInfo.hasNextPage && page.pageInfo.endCursor && !reachesBack()) {
		if (pages === MAX_PAGES) break;
		page = await nextPage(page.pageInfo.endCursor);
		releases.push(...published(page.nodes));
		pages++;
	}
	const cutShort = page.pageInfo.hasNextPage && !reachesBack();

	const months = new Map<string, ReleaseMonth>();
	for (const release of releases) {
		if (release.publishedAt < since) continue;
		const month = release.publishedAt.slice(0, 7);
		const entry = months.get(month);
		if (!entry) months.set(month, { repo, month, count: 1, latest: release });
		else {
			entry.count++;
			if (release.publishedAt > entry.latest.publishedAt) entry.latest = release;
		}
	}
	const sorted = [...months.values()].sort((a, b) => b.month.localeCompare(a.month));
	return cutShort ? sorted.slice(0, -1) : sorted;
}
