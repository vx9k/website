import type { Locale } from "../i18n";
import type { SearchResult } from "./search";
import { type Answer, answerReader } from "./stream";

/** Searches by words, and by meaning too once the visitor has finished typing. */
export async function searchSite(
	query: string,
	locale: Locale,
	{ meaning, signal }: { meaning: boolean; signal: AbortSignal },
): Promise<SearchResult[]> {
	const params = new URLSearchParams({ q: query, lang: locale });
	if (meaning) params.set("meaning", "1");
	const response = await fetch(`/api/search?${params}`, { signal });
	if (!response.ok) return [];
	return ((await response.json()) as { results: SearchResult[] }).results;
}

const PROBLEMS = ["question", "human", "full", "failed"] as const;
export type AskProblem = (typeof PROBLEMS)[number];

/** Asks a question; `onAnswer` gets the answer so far each time more of it arrives. */
export async function askSite(
	question: string,
	locale: Locale,
	token: string,
	{ signal, onAnswer }: { signal: AbortSignal; onAnswer: (answer: Answer) => void },
): Promise<AskProblem | null> {
	const response = await fetch("/api/ask", {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({ question, lang: locale, token }),
		signal,
	});
	if (!response.ok || !response.body) {
		const { error } = (await response.json().catch(() => ({}))) as { error?: unknown };
		return PROBLEMS.find((p) => p === error) ?? "failed";
	}
	const read = answerReader();
	const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
	let answer: Answer | undefined;
	for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
		answer = read(chunk.value);
		onAnswer(answer);
	}
	return answer?.text ? null : "failed";
}
