import { LOCALES, type Locale } from "../i18n";
import { getPassages, type Passage } from "./passages";

// One model for both languages, so a question in Spanish finds an English idea.
const MODEL = "@cf/baai/bge-m3";
const INDEXED_KEY = "search:indexed";

type Deps = { ai: Ai; index: VectorizeIndex };

async function embed(ai: Ai, text: string[]): Promise<number[][]> {
	const output = (await ai.run(MODEL, { text })) as { data?: number[][] };
	if (output.data?.length !== text.length) throw new Error("The embedding model sent no vectors");
	return output.data;
}

const describe = (p: Passage) => [p.title, p.heading, p.text].filter(Boolean).join(". ");

async function fingerprint(passages: Passage[]): Promise<string> {
	const bytes = new TextEncoder().encode(JSON.stringify([MODEL, passages]));
	const digest = await crypto.subtle.digest("SHA-256", bytes);
	return btoa(String.fromCharCode(...new Uint8Array(digest)));
}

/**
 * Puts the site's passages in Vectorize, a namespace for each language. Runs after a
 * deploy and only when the text changed, so it rarely costs any neurons. Vectors of
 * passages that no longer exist stay behind; a search skips ids it doesn't know.
 */
export async function indexPassages(kv: KVNamespace, deps: Deps): Promise<"indexed" | "current"> {
	const all = LOCALES.flatMap((locale) => getPassages(locale));
	const now = await fingerprint(all);
	if ((await kv.get(INDEXED_KEY)) === now) return "current";
	const vectors = await embed(deps.ai, all.map(describe));
	await deps.index.upsert(
		all.map((p, i) => ({ id: p.id, namespace: p.locale, values: vectors[i] ?? [] })),
	);
	await kv.put(INDEXED_KEY, now);
	return "indexed";
}

/** The passages nearest in meaning to the query, nearest first. */
export async function searchMeaning(
	deps: Deps,
	passages: Passage[],
	query: string,
	locale: Locale,
): Promise<Passage[]> {
	const [vector] = await embed(deps.ai, [query]);
	if (!vector) return [];
	const { matches } = await deps.index.query(vector, { topK: 8, namespace: locale });
	const byId = new Map(passages.map((p) => [p.id, p]));
	return matches.flatMap((m) => byId.get(m.id) ?? []);
}
