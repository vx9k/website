const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
	["year", 365 * 86_400],
	["month", 30 * 86_400],
	["week", 7 * 86_400],
	["day", 86_400],
	["hour", 3_600],
];

/**
 * "3 days ago", measured from `now` rather than the clock, so a cached page reads the
 * same until it's next rendered.
 */
export function relativeTime(then: string, now: string): string {
	const seconds = Math.max(0, (Date.parse(now) - Date.parse(then)) / 1000);
	for (const [unit, size] of STEPS) {
		if (seconds >= size) return format.format(-Math.floor(seconds / size), unit);
	}
	return "just now";
}

/** The text without emoji (the design has none), spaces tidied. */
export function withoutEmoji(text: string): string {
	return text
		.replace(/\p{Extended_Pictographic}️?/gu, "")
		.replace(/\s{2,}/g, " ")
		.trim();
}

/** `446 of 815 commits`: how much of a repo's history is vx's. */
export function commitShare(mine: number, total: number): string {
	const n = (x: number) => x.toLocaleString("en");
	return `${n(mine)} of ${n(total)} ${total === 1 ? "commit" : "commits"}`;
}
