"use client";

import {
	type Dispatch,
	type SetStateAction,
	useEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import { PauseIcon, PlayIcon } from "@/components/icons";
import { getMessages, type Locale } from "@/lib/i18n";
import { useLive } from "@/lib/live/client";
import type { Strands } from "@/lib/strands/page";

const MOTION = "(prefers-reduced-motion: no-preference)";
const subscribe = (listener: () => void) => {
	const query = matchMedia(MOTION);
	query.addEventListener("change", listener);
	return () => query.removeEventListener("change", listener);
};
const allowed = () => matchMedia(MOTION).matches;

/** What the visitor chose with the button, until they leave the site. */
let chosen: boolean | null = null;
/** Graphics can be taken away, as phones do in the background; this often they are asked back. */
const ATTEMPTS = 3;

/**
 * The home page's strands. The rendered picture is there from the start; then the same
 * strands are drawn live over it, and move. With reduced motion they are drawn once and lie
 * still until the visitor sets them in motion. Without WebGPU or WebGL 2 the picture stays.
 */
export function StrandsScene({ locale }: { locale: Locale }) {
	const [attempt, setAttempt] = useState(0);
	return (
		<div className="scene">
			{attempt < ATTEMPTS ? (
				<LiveStrands key={attempt} locale={locale} countAttempt={setAttempt} />
			) : null}
		</div>
	);
}

function LiveStrands({
	locale,
	countAttempt,
}: {
	locale: Locale;
	countAttempt: Dispatch<SetStateAction<number>>;
}) {
	const t = getMessages(locale).home;
	const canvas = useRef<HTMLCanvasElement>(null);
	const [strands, setStrands] = useState<Strands | null>(null);
	const [choice, setChoice] = useState(chosen);
	const mayMove = useSyncExternalStore(subscribe, allowed, () => false);
	const playing = choice ?? mayMove;
	const live = useLive();
	const before = useRef(live);

	useEffect(() => {
		let gone = false;
		let started: Strands | null = null;
		// It waits for the page, so nothing the visitor came for waits for it.
		const start = async () => {
			const { animate } = await import("@/lib/strands/page");
			if (gone || !canvas.current) return;
			started = await animate(canvas.current, (again) =>
				countAttempt((n) => (again ? n + 1 : ATTEMPTS)),
			).catch(() => null);
			if (gone) started?.stop();
			else setStrands(started);
		};
		if (document.readyState === "complete") start();
		else window.addEventListener("load", start, { once: true });
		return () => {
			gone = true;
			window.removeEventListener("load", start);
			started?.stop();
		};
	}, [countAttempt]);

	useEffect(() => strands?.play(playing), [strands, playing]);

	useEffect(() => {
		const was = before.current;
		before.current = live;
		// The first answer, and the one after a lost connection, are news to this page only.
		if (was.here === null || live.here === null) return;
		if (live.events[0]?.id !== was.events[0]?.id) strands?.signal("push");
		else if (live.here > was.here) strands?.signal("arrival");
	}, [live, strands]);

	return (
		<>
			{/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas can't be focused. */}
			<canvas ref={canvas} aria-hidden="true" data-drawn={strands?.name} />
			{strands ? (
				<button
					type="button"
					className="h-button h-glass absolute top-21 right-4 z-10 size-11 p-0 md:top-auto md:right-6 md:bottom-6"
					onClick={() => {
						chosen = !playing;
						setChoice(chosen);
					}}
				>
					{playing ? <PauseIcon /> : <PlayIcon />}
					<span className="sr-only">{playing ? t.pause : t.play}</span>
				</button>
			) : null}
		</>
	);
}
