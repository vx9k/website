import type { SearchResult } from "./search";

/** The answer so far, as the visitor's page puts it together. */
export type Answer = { text: string; sources: SearchResult[]; done: boolean };

/**
 * Reads the event stream of `/api/ask`: first the sources, then the model's own events,
 * passed on untouched so that streaming costs the Worker no time.
 */
export function answerReader() {
	let rest = "";
	const answer: Answer = { text: "", sources: [], done: false };
	return (chunk: string): Answer => {
		const lines = (rest + chunk).split("\n");
		rest = lines.pop() ?? "";
		for (const line of lines) {
			if (!line.startsWith("data:")) continue;
			const data = line.slice(5).trim();
			if (data === "[DONE]") {
				answer.done = true;
				continue;
			}
			try {
				const event = JSON.parse(data) as {
					sources?: SearchResult[];
					response?: unknown;
					choices?: { delta?: { content?: unknown } }[];
				};
				if (event.sources) answer.sources = event.sources;
				const piece = event.choices?.[0]?.delta?.content ?? event.response;
				if (typeof piece === "string") answer.text += piece;
			} catch {
				// Not one of the events this page knows; the next one may be.
			}
		}
		return { ...answer };
	};
}

export type AnswerPart = { text: string } | { source: number };

/** Splits `… on the GPU [2].` into text and the numbers of sources that exist. */
export function answerParts(text: string, sources: number): AnswerPart[] {
	return text.split(/ *(\[\d+(?:,\s*\d+)*\])/).flatMap((part): AnswerPart[] => {
		if (!/^\[[\d,\s]+\]$/.test(part)) return part ? [{ text: part }] : [];
		const numbers = part.match(/\d+/g)?.map(Number) ?? [];
		return numbers.filter((n) => n >= 1 && n <= sources).map((source) => ({ source }));
	});
}
