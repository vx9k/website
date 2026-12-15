"use client";

import { useEffect, useRef } from "react";
import { TURNSTILE_SCRIPT_ID, TURNSTILE_SITE_KEY } from "@/lib/turnstile-site-key";

type TurnstileApi = {
	render: (el: HTMLElement, opts: { sitekey: string; theme: "dark" }) => string;
	reset: (id: string) => void;
	remove: (id: string) => void;
};
declare global {
	interface Window {
		turnstile?: TurnstileApi;
	}
}

/** Resets the widget for a fresh token; a token can only be used once. */
export function resetTurnstile(): void {
	const el = document.querySelector<HTMLElement>("[data-turnstile-id]");
	const id = el?.dataset.turnstileId;
	if (id) window.turnstile?.reset(id);
}

/**
 * The Turnstile widget, rendered explicitly once React has mounted. Letting Turnstile
 * render itself into server HTML raced hydration, which could wipe the widget. It adds
 * the hidden `cf-turnstile-response` field to the surrounding form.
 */
export function Turnstile() {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const el = ref.current;
		let id: string | undefined;
		const render = () => {
			if (!el || !window.turnstile || id) return;
			id = window.turnstile.render(el, { sitekey: TURNSTILE_SITE_KEY, theme: "dark" });
			el.dataset.turnstileId = id;
		};
		const script = document.getElementById(TURNSTILE_SCRIPT_ID);
		if (window.turnstile) render();
		else script?.addEventListener("load", render, { once: true });
		return () => {
			script?.removeEventListener("load", render);
			if (id) window.turnstile?.remove(id);
		};
	}, []);

	return <div ref={ref} className="min-h-[65px]" />;
}
