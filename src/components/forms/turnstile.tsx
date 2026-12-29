"use client";

import { useEffect, useRef } from "react";
import type { Locale } from "@/lib/i18n";
import { useThemeChoice } from "@/lib/theme";
import { loadTurnstile, widgetOptions } from "@/lib/turnstile-widget";

/**
 * The Turnstile widget, rendered once React has mounted: letting Turnstile render itself
 * into server HTML raced hydration, which could wipe it. It adds the hidden
 * `cf-turnstile-response` field to the form around it. A token works once, so give the
 * component a new `key` after each answer.
 */
export function Turnstile({ locale }: { locale: Locale }) {
	const ref = useRef<HTMLDivElement>(null);
	const theme = useThemeChoice();

	useEffect(() => {
		const el = ref.current;
		let remove: (() => void) | undefined;
		let gone = false;
		loadTurnstile()
			.then((turnstile) => {
				if (gone || !el) return;
				const id = turnstile.render(el, { ...widgetOptions(locale, theme), size: "flexible" });
				remove = () => turnstile.remove(id);
			})
			// Without it the server answers that it couldn't confirm a person, which says enough.
			.catch(() => {});
		return () => {
			gone = true;
			remove?.();
		};
	}, [locale, theme]);

	return <div ref={ref} className="min-h-[65px] w-full max-w-[400px]" />;
}
