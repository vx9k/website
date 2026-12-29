import type { Locale } from "./i18n";
import type { ThemeChoice } from "./theme";
import { TURNSTILE_SITE_KEY } from "./turnstile-site-key";

type Options = {
	sitekey: string;
	language: Locale;
	theme: "auto" | "light" | "dark";
	size?: "flexible";
	appearance?: "interaction-only";
	callback?: (token: string) => void;
	"error-callback"?: () => boolean;
};
type TurnstileApi = {
	render: (el: HTMLElement, options: Options) => string;
	remove: (id: string) => void;
};
declare global {
	interface Window {
		turnstile?: TurnstileApi;
	}
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<TurnstileApi> | undefined;

/** Loads Turnstile the first time something needs it, so most pages never do. */
export function loadTurnstile(): Promise<TurnstileApi> {
	loading ??= new Promise<TurnstileApi>((resolve, reject) => {
		const script = document.createElement("script");
		script.src = SCRIPT;
		script.onload = () =>
			window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile didn't start"));
		script.onerror = () => reject(new Error("Turnstile didn't load"));
		document.head.appendChild(script);
	}).catch((error) => {
		// The next attempt may find the network back.
		loading = undefined;
		throw error;
	});
	return loading;
}

/** The look and language of a widget. */
export const widgetOptions = (locale: Locale, theme: ThemeChoice): Options => ({
	sitekey: TURNSTILE_SITE_KEY,
	language: locale,
	theme: theme === "system" ? "auto" : theme,
});

/**
 * One token, for one request. The check runs out of sight in `el` and shows itself only
 * if it needs the visitor to do something.
 */
export async function turnstileToken(
	el: HTMLElement,
	locale: Locale,
	theme: ThemeChoice,
): Promise<string> {
	const turnstile = await loadTurnstile();
	let id: string | undefined;
	try {
		return await new Promise<string>((resolve, reject) => {
			id = turnstile.render(el, {
				...widgetOptions(locale, theme),
				appearance: "interaction-only",
				callback: resolve,
				"error-callback": () => {
					reject(new Error("Turnstile refused"));
					return true;
				},
			});
		});
	} finally {
		if (id) turnstile.remove(id);
	}
}
