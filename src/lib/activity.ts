import type { Calendar, GithubData, Release } from "./github/types";
import { type Project, repoOf } from "./projects";

const DAY_MS = 86_400_000;

/** The date of the calendar's nth day. */
export const dayAt = (calendar: Pick<Calendar, "start">, index: number): string =>
	new Date(Date.parse(`${calendar.start}T00:00:00Z`) + index * DAY_MS).toISOString().slice(0, 10);

/**
 * How bright each day is, from 0 (nothing) to 4. The steps are quarters of the days that
 * had any contribution, so one very busy day doesn't dim all the others.
 */
export function levels(days: number[]): number[] {
	const busy = days.filter((n) => n > 0).sort((a, b) => a - b);
	const at = (q: number) => busy[Math.floor((busy.length - 1) * q)] ?? 0;
	const steps = [at(0.25), at(0.5), at(0.75)];
	return days.map((n) => (n === 0 ? 0 : 1 + steps.filter((step) => n > step).length));
}

export type MonthTotal = { month: string; count: number };

/** Contributions per month, newest first. */
export function monthTotals(calendar: Calendar): MonthTotal[] {
	const months = new Map<string, number>();
	calendar.days.forEach((count, i) => {
		const month = dayAt(calendar, i).slice(0, 7);
		months.set(month, (months.get(month) ?? 0) + count);
	});
	return [...months].map(([month, count]) => ({ month, count })).reverse();
}

export type LanguageShare = { name: string | null; share: number };

/**
 * The languages of all the projects by size of code, largest first. What falls under one
 * percent, or past the sixth, is summed as "other" (`name: null`).
 */
export function languageShares(projects: Project[], gh: GithubData): LanguageShare[] {
	const bytes = new Map<string, number>();
	for (const p of projects) {
		for (const l of gh.repos[repoOf(p)]?.languages ?? [])
			bytes.set(l.name, (bytes.get(l.name) ?? 0) + l.bytes);
	}
	const total = [...bytes.values()].reduce((a, b) => a + b, 0);
	if (total === 0) return [];
	const all = [...bytes]
		.map(([name, n]) => ({ name, share: n / total }))
		.sort((a, b) => b.share - a.share);
	const shown = all.filter((l, i) => i < 6 && l.share >= 0.01);
	const other = all.slice(shown.length).reduce((sum, l) => sum + l.share, 0);
	return other > 0 ? [...shown, { name: null, share: other }] : shown;
}

export type TimelineEntry =
	| { kind: "created"; project: Project; at: string }
	| { kind: "released"; project: Project; count: number; latest: Release };
export type TimelineMonth = { month: string; entries: TimelineEntry[] };

/** Releases and new repositories by month, newest first. */
export function timeline(projects: Project[], gh: GithubData): TimelineMonth[] {
	const byRepo = new Map(projects.map((p) => [repoOf(p), p]));
	const months = new Map<string, TimelineEntry[]>();
	const add = (month: string, entry: TimelineEntry) =>
		months.set(month, [...(months.get(month) ?? []), entry]);
	for (const r of gh.releases) {
		const project = byRepo.get(r.repo);
		if (project) add(r.month, { kind: "released", project, count: r.count, latest: r.latest });
	}
	const created = projects
		.flatMap((project) => {
			const at = gh.repos[repoOf(project)]?.createdAt;
			return at ? [{ kind: "created" as const, project, at }] : [];
		})
		.sort((a, b) => b.at.localeCompare(a.at));
	for (const entry of created) add(entry.at.slice(0, 7), entry);
	return [...months]
		.map(([month, entries]) => ({ month, entries }))
		.sort((a, b) => b.month.localeCompare(a.month));
}

export type ActivityTotals = {
	thisYear: number;
	activeDays: number;
	commits: number;
	releases: number;
};

export function totals(projects: Project[], gh: GithubData): ActivityTotals {
	return {
		thisYear: gh.contributionsThisYear,
		activeDays: gh.calendar.days.filter((n) => n > 0).length,
		commits: projects.reduce((sum, p) => sum + (gh.repos[repoOf(p)]?.commits ?? 0), 0),
		releases: gh.releases.reduce((sum, r) => sum + r.count, 0),
	};
}
