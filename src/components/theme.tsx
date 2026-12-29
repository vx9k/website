"use client";

import { getMessages, type Locale } from "@/lib/i18n";
import { chooseTheme, oppositeTheme, type ThemeChoice, useThemeChoice } from "@/lib/theme";
import { MoonIcon, SunIcon } from "./icons";

/**
 * The sun or moon in the bar. Both are in the page and the stylesheet shows the one that
 * fits, because the server can't know which theme the visitor sees.
 */
export function ThemeButton({ locale, className }: { locale: Locale; className: string }) {
	const t = getMessages(locale).theme;
	return (
		<button type="button" className={className} onClick={() => chooseTheme(oppositeTheme())}>
			<span className="by-night">
				<SunIcon />
				<span className="sr-only">{t.toLight}</span>
			</span>
			<span className="by-day">
				<MoonIcon />
				<span className="sr-only">{t.toDark}</span>
			</span>
		</button>
	);
}

const CHOICES: ThemeChoice[] = ["system", "light", "dark"];

/** System, light or dark, at the foot of every page. */
export function ThemeSelect({ locale }: { locale: Locale }) {
	const t = getMessages(locale).theme;
	const choice = useThemeChoice();
	return (
		<fieldset className="seg text-[14px]">
			<legend className="sr-only">{t.label}</legend>
			{CHOICES.map((value) => (
				<label key={value}>
					<input
						type="radio"
						name="theme"
						value={value}
						checked={choice === value}
						onChange={() => chooseTheme(value)}
					/>
					<span>{t[value]}</span>
				</label>
			))}
		</fieldset>
	);
}
