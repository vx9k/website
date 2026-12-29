import { PASSAGES } from "@/generated/passages";
import type { GithubData } from "../github/types";
import { getMessages, type Locale } from "../i18n";
import { getProjects, repoOf } from "../projects";

/** A piece of the site's own text, small enough to quote and to link to. */
export type Passage = {
	/** `en/hemalith/2`: language, page and place on it. */
	id: string;
	locale: Locale;
	/** The English path; a Spanish passage is linked under `/es`. */
	path: string;
	title: string;
	heading: string | null;
	text: string;
};

/** What the home and contact pages say about vx. */
function about(locale: Locale): Passage {
	const { home, contact } = getMessages(locale);
	return {
		id: `${locale}/vx/0`,
		locale,
		path: "/",
		title: "vx",
		heading: null,
		text: `${home.description} ${home.what} ${home.open}. ${home.availabilityText} ${contact.description}`,
	};
}

export function getPassages(locale: Locale): Passage[] {
	return [about(locale), ...PASSAGES.filter((p) => p.locale === locale)];
}

/** The live figures as a passage, so a question about numbers has something to stand on. */
export function figuresPassage(gh: GithubData, locale: Locale): Passage {
	const t = getMessages(locale);
	const lines = getProjects().flatMap((p) => {
		const f = gh.repos[repoOf(p)];
		if (!f) return [];
		const release = f.latestRelease ? `, ${t.project.latest(f.latestRelease.tag)}` : "";
		return [
			`${p.title}: ${t.project.share(f.commits, f.totalCommits)}, ${t.project.stars(f.stars)}, ${f.language ?? ""}${release}.`,
		];
	});
	return {
		id: `${locale}/figures/0`,
		locale,
		path: "/activity",
		title: t.activity.title,
		heading: null,
		text: `${t.activity.contributionsYear(gh.calendar.total)}. ${lines.join(" ")}`,
	};
}
