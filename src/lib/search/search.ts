import { type Locale, localePath } from "../i18n";
import { searchMeaning } from "./meaning";
import { getPassages, type Passage } from "./passages";
import { excerpt, searchWords } from "./words";

export const QUERY_MAX = 300;
const LIMIT = 8;

export type SearchResult = { title: string; heading: string | null; url: string; excerpt: string };

/**
 * Merges rankings by position alone (reciprocal rank fusion), because the two kinds of
 * score can't be compared.
 */
export function fuse(rankings: Passage[][]): Passage[] {
	const scores = new Map<Passage, number>();
	for (const ranking of rankings) {
		ranking.forEach((passage, i) => {
			scores.set(passage, (scores.get(passage) ?? 0) + 1 / (60 + i));
		});
	}
	return [...scores].sort((a, b) => b[1] - a[1]).map(([passage]) => passage);
}

/** The best passages by words, and by meaning too when `deps` is given and answers. */
export async function findPassages(
	query: string,
	locale: Locale,
	deps?: { ai?: Ai; index?: VectorizeIndex },
): Promise<Passage[]> {
	const passages = getPassages(locale);
	const byWords = searchWords(passages, query);
	if (!deps?.ai || !deps.index) return byWords.slice(0, LIMIT);
	try {
		const byMeaning = await searchMeaning(
			{ ai: deps.ai, index: deps.index },
			passages,
			query,
			locale,
		);
		return fuse([byWords, byMeaning]).slice(0, LIMIT);
	} catch (error) {
		// The day's neurons are spent, or Vectorize is away: the words still work.
		console.error("Couldn't search by meaning", error);
		return byWords.slice(0, LIMIT);
	}
}

export const toResult = (p: Passage, query: string): SearchResult => ({
	title: p.title,
	heading: p.heading,
	url: localePath(p.locale, p.path),
	excerpt: excerpt(p.text, query),
});
