import { describe, expect, it } from "vitest";
import { commitShare, relativeTime, withoutEmoji } from "@/lib/format";

const NOW = "2026-12-15T06:00:00.000Z";

describe("relativeTime", () => {
	it.each([
		["2026-12-15T05:59:30.000Z", "just now"],
		["2026-12-15T05:00:00.000Z", "1 hour ago"],
		["2026-12-15T01:00:00.000Z", "5 hours ago"],
		["2026-12-14T06:00:00.000Z", "yesterday"],
		["2026-12-12T06:00:00.000Z", "3 days ago"],
		["2026-12-12T10:00:00.000Z", "2 days ago"],
		["2026-11-30T09:00:00.000Z", "2 weeks ago"],
		["2026-09-01T00:00:00.000Z", "3 months ago"],
		["2024-12-01T00:00:00.000Z", "2 years ago"],
	])("%s reads as %s", (then, expected) => {
		expect(relativeTime(then, NOW)).toBe(expected);
	});

	it("never reads a future time as past", () => {
		expect(relativeTime("2026-12-15T07:00:00.000Z", NOW)).toBe("just now");
	});
});

describe("withoutEmoji", () => {
	it("drops emoji and the space they leave", () => {
		expect(withoutEmoji("💩 A poop-themed terminal")).toBe("A poop-themed terminal");
		expect(withoutEmoji("Fast ⚡️ and small")).toBe("Fast and small");
	});

	it("keeps ordinary punctuation and symbols", () => {
		expect(withoutEmoji("C11 & Vulkan: 3/4 done (#1)")).toBe("C11 & Vulkan: 3/4 done (#1)");
	});
});

describe("commitShare", () => {
	it("says how many of the commits are vx's", () => {
		expect(commitShare(446, 815)).toBe("446 of 815 commits");
		expect(commitShare(1, 1)).toBe("1 of 1 commit");
		expect(commitShare(1200, 3400)).toBe("1,200 of 3,400 commits");
	});
});
