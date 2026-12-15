export type Verdict = { safe: true } | { safe: false; category: string };

const MODEL = "@cf/meta/llama-guard-3-8b";

// Llama Guard 3's hazard categories.
const CATEGORIES: Record<string, string> = {
	S1: "violent crimes",
	S2: "non-violent crimes",
	S3: "sex-related crimes",
	S4: "child sexual exploitation",
	S5: "defamation",
	S6: "specialized advice",
	S7: "privacy",
	S8: "intellectual property",
	S9: "indiscriminate weapons",
	S10: "hate",
	S11: "suicide and self-harm",
	S12: "sexual content",
	S13: "elections",
	S14: "code interpreter abuse",
};

const unsafe = (code: string | undefined): Verdict => ({
	safe: false,
	category: (code && CATEGORIES[code.trim().toUpperCase()]) || "unsafe",
});

/**
 * Asks Llama Guard whether a note is safe. Workers AI answers either with the model's
 * text ("safe", or "unsafe" and a code on the next line) or with `{ safe, categories }`.
 * Anything else throws, and the caller holds the note.
 */
export async function classify(ai: Ai, text: string): Promise<Verdict> {
	const output = (await ai.run(MODEL, { messages: [{ role: "user", content: text }] })) as {
		response?: unknown;
	};
	const response = output?.response;
	if (typeof response === "string") {
		const [first, code] = response.trim().split(/\s+/);
		if (first === "safe") return { safe: true };
		if (first === "unsafe") return unsafe(code?.split(",")[0]);
	} else if (response && typeof response === "object" && "safe" in response) {
		const { safe, categories } = response as { safe?: unknown; categories?: unknown };
		if (safe === true) return { safe: true };
		if (safe === false)
			return unsafe(Array.isArray(categories) ? String(categories[0] ?? "") : undefined);
	}
	throw new Error(`Llama Guard gave an answer that can't be read: ${JSON.stringify(response)}`);
}
