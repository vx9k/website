import { englishDataset, englishRecommendedTransformers, RegExpMatcher } from "obscenity";

const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });

const isWordChar = (c: string | undefined) => c !== undefined && /[\p{L}\p{N}]/u.test(c);

/**
 * Masks profanity as its first letter and asterisks ("f******"). A match is widened
 * to the whole word it sits in, so "fucking" is masked whole, not "f***ing".
 */
export function maskProfanity(text: string): string {
	const chars = [...text];
	// obscenity's indices count UTF-16 code units; map them to code points.
	const toPoint: number[] = [];
	let unit = 0;
	chars.forEach((c, i) => {
		for (let k = 0; k < c.length; k++) toPoint[unit + k] = i;
		unit += c.length;
	});
	for (const match of matcher.getAllMatches(text, true)) {
		let start = toPoint[match.startIndex] ?? 0;
		let end = toPoint[match.endIndex] ?? chars.length - 1;
		while (start > 0 && isWordChar(chars[start - 1])) start--;
		while (end < chars.length - 1 && isWordChar(chars[end + 1])) end++;
		for (let i = start + 1; i <= end; i++) chars[i] = "*";
	}
	return chars.join("");
}
