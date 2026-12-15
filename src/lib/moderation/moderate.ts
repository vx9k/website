import type { Verdict } from "./classify";
import { maskProfanity } from "./profanity";

export type ModerationResult = {
	status: "published" | "held";
	reason: string | null;
	body: string;
};

const LINK = /https?:\/\/|www\./i;

/**
 * Decides a note's fate. The stored body is always masked; the classifier sees the
 * original, since masking would hide what it needs to judge. A note is held when it has
 * a link, when the classifier calls it unsafe, or when the classifier can't be reached.
 */
export async function moderate(
	body: string,
	deps: { classify: (text: string) => Promise<Verdict> },
): Promise<ModerationResult> {
	const masked = maskProfanity(body);
	let verdict: Verdict;
	try {
		verdict = await deps.classify(body);
	} catch (error) {
		console.error("Moderation model failed; holding the note", error);
		return { status: "held", reason: "unchecked", body: masked };
	}
	if (!verdict.safe) return { status: "held", reason: verdict.category, body: masked };
	if (LINK.test(body)) return { status: "held", reason: "links", body: masked };
	return { status: "published", reason: null, body: masked };
}

/**
 * A whole note: the name is shown beside the body, so it gets the same checks. The
 * classifier and the link check see both together; each is masked on its own.
 */
export async function moderateNote(
	note: { name: string; body: string },
	deps: { classify: (text: string) => Promise<Verdict> },
): Promise<ModerationResult & { name: string }> {
	const result = await moderate(`${note.name}\n${note.body}`, deps);
	return { ...result, name: maskProfanity(note.name), body: maskProfanity(note.body) };
}
