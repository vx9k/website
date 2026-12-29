import { useSyncExternalStore } from "react";
import { THEME_KEY } from "./theme-script";

export type Theme = "light" | "dark";
export type ThemeChoice = Theme | "system";

const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";

const listeners = new Set<() => void>();
const notify = () => {
	for (const listener of listeners) listener();
};

function current(): ThemeChoice {
	const theme = document.documentElement.dataset.theme;
	return isTheme(theme) ? theme : "system";
}

function apply(choice: ThemeChoice): void {
	if (choice === "system") delete document.documentElement.dataset.theme;
	else document.documentElement.dataset.theme = choice;
	notify();
}

/** Picks a theme. The choice is the one thing the site keeps on a visitor's device. */
export function chooseTheme(choice: ThemeChoice): void {
	apply(choice);
	try {
		if (choice === "system") localStorage.removeItem(THEME_KEY);
		else localStorage.setItem(THEME_KEY, choice);
	} catch {
		// Storage can be blocked; the choice then lasts as long as the page.
	}
}

/** The other theme than the one on screen. */
export function oppositeTheme(): Theme {
	const choice = current();
	const dark =
		choice === "system" ? !matchMedia("(prefers-color-scheme: light)").matches : choice === "dark";
	return dark ? "light" : "dark";
}

function subscribe(listener: () => void): () => void {
	const fromOtherTab = (event: StorageEvent) => {
		if (event.key === THEME_KEY) apply(isTheme(event.newValue) ? event.newValue : "system");
	};
	listeners.add(listener);
	window.addEventListener("storage", fromOtherTab);
	return () => {
		listeners.delete(listener);
		window.removeEventListener("storage", fromOtherTab);
	};
}

export const useThemeChoice = (): ThemeChoice =>
	useSyncExternalStore(subscribe, current, () => "system");
