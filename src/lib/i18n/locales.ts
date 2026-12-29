export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];

/** How numbers and dates are written in each language. */
export const FORMAT: Record<Locale, string> = { en: "en", es: "es-UY" };

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

/** `/activity` in English is `/es/activity` in Spanish; the home page is `/es`. */
export function localePath(locale: Locale, path: string): string {
	if (locale === "en") return path;
	return path === "/" || path.startsWith("/#") ? `/es${path.slice(1)}` : `/es${path}`;
}

/** The language a path is in, and the same path in English. */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
	if (pathname === "/es") return { locale: "es", path: "/" };
	if (pathname.startsWith("/es/")) return { locale: "es", path: pathname.slice(3) };
	return { locale: "en", path: pathname };
}

/** `canonical` and `hreflang` links for a page that exists in both languages. */
export function alternates(locale: Locale, path: string) {
	return {
		canonical: localePath(locale, path),
		languages: { en: path, es: localePath("es", path), "x-default": path },
	};
}
