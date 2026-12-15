type Range = { type: string; q: number };

function parseAccept(accept: string): Range[] {
	return accept
		.split(",")
		.map((part) => {
			const [type = "", ...params] = part.trim().split(";");
			const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
			const value = q ? Number(q.slice(2)) : 1;
			return { type: type.trim().toLowerCase(), q: Number.isFinite(value) ? value : 0 };
		})
		.filter((r) => r.type);
}

/** The highest q any range in the list gives a media type, counting wildcards. */
function qualityFor(ranges: Range[], type: string): number {
	const [major] = type.split("/");
	return Math.max(
		0,
		...ranges
			.filter((r) => r.type === type || r.type === `${major}/*` || r.type === "*/*")
			.map((r) => r.q),
	);
}

/**
 * True only when the client names text/markdown itself, with q at least as high as
 * HTML's. Browsers send wildcards that would match Markdown; those get HTML.
 */
export function prefersMarkdown(accept: string | null): boolean {
	if (!accept) return false;
	const ranges = parseAccept(accept);
	const markdown = Math.max(0, ...ranges.filter((r) => r.type === "text/markdown").map((r) => r.q));
	return markdown > 0 && markdown >= qualityFor(ranges, "text/html");
}

/** The internal route that renders a page's Markdown twin, or null if it has none. */
export function markdownPathFor(pathname: string): string | null {
	const path = pathname.endsWith(".md") ? pathname.slice(0, -3) : pathname;
	if (path === "" || path === "/" || path === "/index") return pathname === "/index" ? null : "/md";
	if (path === "/guestbook") return "/md/guestbook";
	const work = /^\/work\/([a-z0-9-]+)$/.exec(path);
	return work ? `/md/work/${work[1]}` : null;
}
