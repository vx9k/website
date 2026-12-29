"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useLive } from "@/lib/live/client";
import type { Strands } from "@/lib/strands/page";

const MOTION = "(prefers-reduced-motion: no-preference)";
const subscribe = (listener: () => void) => {
	const query = matchMedia(MOTION);
	query.addEventListener("change", listener);
	return () => query.removeEventListener("change", listener);
};
const allowed = () => matchMedia(MOTION).matches;

/**
 * Light on the home page's strands, over the rendered picture: it follows the pointer, and
 * a pulse runs down a strand when someone arrives or a push reaches GitHub. With reduced
 * motion, or without WebGL 2, there is only the picture.
 */
export function StrandsLight() {
	const moves = useSyncExternalStore(subscribe, allowed, () => false);
	return moves ? <Canvas /> : null;
}

function Canvas() {
	const canvas = useRef<HTMLCanvasElement>(null);
	const strands = useRef<Strands | null>(null);
	const live = useLive();
	const before = useRef(live);

	useEffect(() => {
		let gone = false;
		// It waits for the page, so nothing the visitor came for waits for it.
		const start = async () => {
			const { animate } = await import("@/lib/strands/page");
			if (!gone && canvas.current) strands.current = animate(canvas.current);
		};
		if (document.readyState === "complete") start();
		else window.addEventListener("load", start, { once: true });
		return () => {
			gone = true;
			window.removeEventListener("load", start);
			strands.current?.stop();
			strands.current = null;
		};
	}, []);

	useEffect(() => {
		const was = before.current;
		before.current = live;
		// The first answer, and the one after a lost connection, are news to this page only.
		if (was.here === null || live.here === null) return;
		if (live.events[0]?.id !== was.events[0]?.id) strands.current?.signal("push");
		else if (live.here > was.here) strands.current?.signal("arrival");
	}, [live]);

	// biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas can't be focused.
	return <canvas ref={canvas} aria-hidden="true" className="strands" />;
}
