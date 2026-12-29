import { describe, expect, it, vi } from "vitest";
import type { ReleaseNode, ReleasePage } from "@/lib/github/queries";
import { releaseMonths } from "@/lib/github/releases";

const release = (day: string, over: Partial<ReleaseNode> = {}): ReleaseNode => ({
	tagName: `v${day}`,
	url: `https://example.com/${day}`,
	publishedAt: `${day}T12:00:00Z`,
	isDraft: false,
	isPrerelease: false,
	...over,
});
const page = (nodes: ReleaseNode[], next: string | null = null): ReleasePage => ({
	pageInfo: { hasNextPage: next !== null, endCursor: next },
	nodes,
});
const SINCE = "2026-01-01T00:00:00.000Z";
const never = async () => {
	throw new Error("There is no next page");
};

describe("releaseMonths", () => {
	it("counts each month and keeps its newest release", async () => {
		const first = page([release("2026-12-14"), release("2026-12-02"), release("2026-11-30")]);
		expect(await releaseMonths("a/b", first, SINCE, never)).toMatchObject([
			{ repo: "a/b", month: "2026-12", count: 2, latest: { tag: "v2026-12-14" } },
			{ repo: "a/b", month: "2026-11", count: 1, latest: { tag: "v2026-11-30" } },
		]);
	});

	it("leaves out drafts and what is older than a year", async () => {
		const first = page([
			release("2026-12-14", { isDraft: true }),
			release("2026-12-13", { publishedAt: null }),
			release("2025-12-31"),
		]);
		expect(await releaseMonths("a/b", first, SINCE, never)).toEqual([]);
	});

	it("reads on until it reaches back a year", async () => {
		const next = vi.fn(async () => page([release("2026-02-01"), release("2025-11-01")], "third"));
		const months = await releaseMonths("a/b", page([release("2026-12-14")], "second"), SINCE, next);
		expect(next.mock.calls).toEqual([["second"]]);
		expect(months.map((m) => m.month)).toEqual(["2026-12", "2026-02"]);
	});

	it("drops the oldest month when there is more than it reads", async () => {
		let month = 12;
		const next = async () => page([release(`2026-${String(--month).padStart(2, "0")}-15`)], "more");
		const months = await releaseMonths("a/b", page([release("2026-12-14")], "more"), SINCE, next);
		// Ten pages reach back to March, whose count would be too low.
		expect(months.at(-1)?.month).toBe("2026-04");
	});
});
