import { describe, expect, it } from "vitest";
import { longDate, monthName, relativeTime, shortMonth, withoutEmoji } from "@/lib/format";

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
		expect(withoutEmoji("🦜 A fast terminal")).toBe("A fast terminal");
		expect(withoutEmoji("Fast ⚡️ and small")).toBe("Fast and small");
	});

	it("keeps ordinary punctuation and symbols", () => {
		expect(withoutEmoji("C11 & Vulkan: 3/4 done (#1)")).toBe("C11 & Vulkan: 3/4 done (#1)");
	});
});

describe("in Spanish", () => {
	it("writes times, dates and months", () => {
		expect(relativeTime("2026-12-12T06:00:00.000Z", NOW, "es")).toBe("hace 3 días");
		expect(relativeTime("2026-12-15T05:59:30.000Z", NOW, "es")).toBe("recién");
		expect(longDate("2026-12-15", "es")).toBe("15 de diciembre de 2026");
		expect(monthName("2026-12", "es")).toBe("Diciembre de 2026");
		expect(shortMonth("2026-01", "es")).toBe("Ene");
	});
});

describe("dates in English", () => {
	it("writes the day first", () => {
		expect(longDate("2026-12-05", "en")).toBe("5 December 2026");
		expect(monthName("2026-12", "en")).toBe("December 2026");
	});
});
