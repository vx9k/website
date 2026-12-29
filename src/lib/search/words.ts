import type { Passage } from "./passages";

// BM25's usual constants: how fast repeats stop counting, and how much length matters.
const K = 1.2;
const B = 0.6;
const TITLE_WEIGHT = 4;
const HEADING_WEIGHT = 2;

const STOP = new Set(
	`a an and are as at by did do does for from has have how i in is it of on or that the this to was
	what when where which who why with you al como con cual de del el en es esta este hay la las lo los
	me mi para por que quien se si sin son su sus un una y`.split(/\s+/),
);

/** Words without accents or case. `C++` and `C11` survive as words. */
export function words(text: string): string[] {
	return (
		text
			.normalize("NFD")
			.replace(/\p{M}/gu, "")
			.toLowerCase()
			.match(/c\+\+|[\p{L}\p{N}]+/gu) ?? []
	);
}

type Indexed = { passage: Passage; counts: Map<string, number>; length: number };

function index(passage: Passage): Indexed {
	const counts = new Map<string, number>();
	const add = (text: string, weight: number) => {
		for (const w of words(text)) counts.set(w, (counts.get(w) ?? 0) + weight);
	};
	add(passage.title, TITLE_WEIGHT);
	if (passage.heading) add(passage.heading, HEADING_WEIGHT);
	add(passage.text, 1);
	return { passage, counts, length: words(passage.text).length };
}

/**
 * Ranks passages by the words they share with the query (BM25). The last word also
 * matches as the start of a longer one, so results appear while someone is typing.
 */
export function searchWords(passages: Passage[], query: string): Passage[] {
	const all = words(query);
	const terms = all.filter((w) => !STOP.has(w));
	if (terms.length === 0) return [];
	const indexed = passages.map(index);
	const mean = indexed.reduce((sum, d) => sum + d.length, 0) / indexed.length;
	const typed = terms.at(-1) === all.at(-1) && !/\s$/.test(query) ? terms.at(-1) : undefined;

	// A word that is whole somewhere is probably finished: longer ones then count for less.
	const finished = typed !== undefined && indexed.some((d) => d.counts.has(typed));

	const frequency = (d: Indexed, term: string) => {
		const exact = d.counts.get(term) ?? 0;
		if (exact || term !== typed || term.length < 2) return exact;
		let best = 0;
		for (const [w, n] of d.counts) if (w.startsWith(term)) best = Math.max(best, n);
		return best * (finished ? 0.2 : 0.7);
	};

	const scores = indexed.map(() => 0);
	for (const term of new Set(terms)) {
		const counts = indexed.map((d) => frequency(d, term));
		const having = counts.filter((n) => n > 0).length;
		const rarity = Math.log(1 + (indexed.length - having + 0.5) / (having + 0.5));
		counts.forEach((n, i) => {
			const length = (indexed[i]?.length ?? 0) / mean;
			scores[i] = (scores[i] ?? 0) + (rarity * n * (K + 1)) / (n + K * (1 - B + B * length));
		});
	}
	return indexed
		.map((d, i) => ({ passage: d.passage, score: scores[i] ?? 0 }))
		.filter((d) => d.score > 0)
		.sort((a, b) => b.score - a.score)
		.map((d) => d.passage);
}

/** The part of a passage around the first word that matched, about 180 characters. */
export function excerpt(text: string, query: string, size = 180): string {
	if (text.length <= size) return text;
	const terms = words(query).filter((w) => !STOP.has(w));
	const plain = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
	const found = terms.map((t) =>
		plain.search(new RegExp(`(?<![\\p{L}\\p{N}])${escapePattern(t)}`, "u")),
	);
	const first = Math.min(...found.filter((i) => i >= 0), text.length);
	const from = first === text.length ? 0 : Math.max(0, first - 60);
	const start = from === 0 ? 0 : text.indexOf(" ", from) + 1;
	const end = start + size >= text.length ? text.length : text.lastIndexOf(" ", start + size);
	return `${start > 0 ? "… " : ""}${text.slice(start, end)}${end < text.length ? " …" : ""}`;
}

const escapePattern = (term: string) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
