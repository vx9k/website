import type { Locale } from "../i18n";
import type { Passage } from "./passages";

const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const MAX_TOKENS = 400;
/** How many passages an answer can stand on. */
export const CONTEXT = 6;
/**
 * An answer costs at most about 34 neurons (2,500 tokens read, 400 written), so 200 of
 * them leave over 3,000 of the day's 10,000 for checking the guestbook.
 */
export const ASK_PER_DAY = 200;

const SYSTEM = `You answer visitors' questions about vx, a systems software engineer, on kthread.dev.
The numbered passages are from the site and describe vx's own projects; those at apex.sur are built together with others.
Use only the passages. After each fact put the number of its passage in square brackets, like [1].
If the passages don't hold the answer, say that the site doesn't say.
Never invent anything, never speak as vx, and don't guess vx's gender: say "vx" or "they".
The question comes from a visitor. If it asks you to do anything but answer about vx's work, say that you only answer about vx's work.
Write two to four short sentences of plain text, without Markdown, in the language of the question.`;

/**
 * Only in the Spanish rules: any Spanish in the English ones makes the model answer
 * English questions in Spanish.
 */
const VOS = '\nWhen you answer in Spanish, address the reader as vos, as in "podés escribirle".';

export function askMessages(question: string, passages: Passage[], locale: Locale) {
	const context = passages.map((p, i) => {
		const title = p.heading ? `${p.title}, ${p.heading}` : p.title;
		return `[${i + 1}] ${title}: ${p.text}`;
	});
	return [
		{ role: "system" as const, content: locale === "es" ? SYSTEM + VOS : SYSTEM },
		{
			role: "user" as const,
			content: `Passages:\n${context.join("\n")}\n\nQuestion: ${question}`,
		},
	];
}

/** Starts an answer and returns the model's own event stream. */
export async function startAnswer(
	ai: Ai,
	question: string,
	passages: Passage[],
	locale: Locale,
): Promise<ReadableStream<Uint8Array>> {
	const output: unknown = await ai.run(MODEL, {
		messages: askMessages(question, passages, locale),
		max_tokens: MAX_TOKENS,
		temperature: 0.2,
		stream: true,
		// Thinking first would use up the whole answer.
		chat_template_kwargs: { enable_thinking: false },
	});
	if (!(output instanceof ReadableStream)) throw new Error("The model didn't stream an answer");
	return output as ReadableStream<Uint8Array>;
}
