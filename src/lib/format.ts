import { FORMAT, type Locale } from "./i18n/locales";

const RELATIVE = {
	en: new Intl.RelativeTimeFormat(FORMAT.en, { numeric: "auto" }),
	es: new Intl.RelativeTimeFormat(FORMAT.es, { numeric: "auto" }),
};
const JUST_NOW: Record<Locale, string> = { en: "just now", es: "recién" };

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
export function relativeTime(then: string, now: string, locale: Locale = "en"): string {
	const seconds = Math.max(0, (Date.parse(now) - Date.parse(then)) / 1000);
	for (const [unit, size] of STEPS) {
		if (seconds >= size) return RELATIVE[locale].format(-Math.floor(seconds / size), unit);
	}
	return JUST_NOW[locale];
}

/** `12 December 2026` in the page's language. */
export function longDate(iso: string, locale: Locale): string {
	return new Date(iso).toLocaleDateString(locale === "en" ? "en-GB" : FORMAT.es, {
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	});
}

/** `December 2026` from `2026-12`, with a capital in both languages. */
export function monthName(month: string, locale: Locale): string {
	const name = new Date(`${month}-01T00:00:00Z`).toLocaleDateString(FORMAT[locale], {
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	});
	return name.charAt(0).toUpperCase() + name.slice(1);
}

/** `Dec` from `2026-12`, for the top of the calendar. */
export function shortMonth(month: string, locale: Locale): string {
	const name = new Date(`${month}-01T00:00:00Z`)
		.toLocaleDateString(FORMAT[locale], { month: "short", timeZone: "UTC" })
		.replace(".", "");
	return name.charAt(0).toUpperCase() + name.slice(1);
}

/** The text without emoji (the design has none), spaces tidied. */
export function withoutEmoji(text: string): string {
	return text
		.replace(/\p{Extended_Pictographic}️?/gu, "")
		.replace(/\s{2,}/g, " ")
		.trim();
}
