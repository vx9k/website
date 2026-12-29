import { describe, expect, it } from "vitest";
import { dayAt, languageShares, levels, monthTotals, timeline, totals } from "@/lib/activity";
import { getProjects } from "@/lib/projects";
import { figures, github } from "./helpers/github";

const projects = getProjects();

describe("the calendar", () => {
	it("dates its days across a month's end", () => {
		expect(dayAt({ start: "2026-02-27" }, 2)).toBe("2026-03-01");
	});

	it("lights days by quarters, so one very busy day doesn't dim the rest", () => {
		expect(levels([0, 1, 2, 3, 4, 500])).toEqual([0, 1, 1, 2, 3, 4]);
		expect(levels([0, 0])).toEqual([0, 0]);
		// Every busy day alike: they all get the same light.
		expect(new Set(levels([5, 5, 5]))).toHaveProperty("size", 1);
	});

	it("sums the months, newest first", () => {
		const calendar = { start: "2026-11-29", days: [1, 2, 4], total: 7 };
		expect(monthTotals(calendar)).toEqual([
			{ month: "2026-12", count: 4 },
			{ month: "2026-11", count: 3 },
		]);
	});
});

describe("languageShares", () => {
	it("adds up to one, with the small ones together at the end", () => {
		const languages = ["C", "Zig", "Rust", "C++", "GLSL", "Nix", "Lua", "Shell"].map((name, i) => ({
			name,
			bytes: 1000 - i * 100,
		}));
		const shares = languageShares(projects, {
			...github,
			repos: { "vx9k/hemalith": figures({ languages }) },
		});
		expect(shares.map((s) => s.name)).toEqual(["C", "Zig", "Rust", "C++", "GLSL", "Nix", null]);
		expect(shares.reduce((sum, s) => sum + s.share, 0)).toBeCloseTo(1);
	});

	it("has none without figures", () => {
		expect(languageShares(projects, { ...github, repos: {} })).toEqual([]);
	});
});

describe("timeline and totals", () => {
	it("puts releases and new repositories in their months, newest first", () => {
		const months = timeline(projects, github);
		expect(months.map((m) => m.month)).toEqual(["2026-12", "2026-08", "2026-05"]);
		expect(months[0]?.entries.map((e) => [e.kind, e.project.title])).toEqual([
			["released", "Arara"],
			["released", "Hemalith"],
		]);
	});

	it("counts across the projects", () => {
		expect(totals(projects, github)).toEqual({
			thisYear: 412,
			activeDays: 30,
			commits: 630,
			releases: 13,
		});
	});
});
