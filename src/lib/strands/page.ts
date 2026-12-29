import { Motion } from "./motion";
import { createRenderer } from "./renderer";
import { AMBER, OUTERMOST, toScene } from "./scene";

/** On a touch screen the lamp follows the scroll, and goes out this long after it. */
const AFTER_SCROLL_MS = 350;

export type Strands = {
	/** Something happened: light runs down the amber strand, or down any other. */
	signal(kind: "push" | "arrival"): void;
	stop(): void;
};

/**
 * Lights the strands in the box around the canvas. It draws only while something moves
 * and the box is on screen. Returns null where the graphics can't; the picture is there
 * either way.
 */
export function animate(canvas: HTMLCanvasElement): Strands | null {
	const box = canvas.parentElement;
	const renderer = box && createRenderer(canvas);
	if (!renderer) return null;

	const motion = new Motion();
	const listening = new AbortController();
	const on = { passive: true, signal: listening.signal };
	let frame = 0;
	let last = 0;
	let seen = false;
	let scrolled: ReturnType<typeof setTimeout> | undefined;

	const tick = (now: number) => {
		const moving = motion.step((now - last) / 1000);
		last = now;
		const { lamp, pulses } = motion.now();
		const day = getComputedStyle(document.documentElement).colorScheme === "light";
		renderer.draw(lamp, pulses, day);
		frame = moving && seen ? requestAnimationFrame(tick) : 0;
	};
	const wake = () => {
		if (frame || !seen) return;
		last = performance.now();
		frame = requestAnimationFrame(tick);
	};

	const size = new ResizeObserver(() => {
		renderer.resize({ width: box.clientWidth, height: box.clientHeight });
		wake();
	});
	const view = new IntersectionObserver(([entry]) => {
		seen = entry?.isIntersecting ?? false;
		wake();
	});
	size.observe(box);
	view.observe(box);

	window.addEventListener(
		"pointermove",
		(event) => {
			if (event.pointerType === "touch" || !seen) return;
			const { left, top, width, height } = box.getBoundingClientRect();
			const at = { x: event.clientX - left, y: event.clientY - top };
			if (at.y > height) motion.leave();
			else motion.point(toScene(at, { width, height }));
			wake();
		},
		on,
	);
	document.documentElement.addEventListener(
		"pointerleave",
		() => {
			motion.leave();
			wake();
		},
		on,
	);
	if (matchMedia("(hover: none)").matches)
		window.addEventListener(
			"scroll",
			() => {
				if (!seen) return;
				const { top, width, height } = box.getBoundingClientRect();
				const done = Math.min(1, Math.max(0, -top / height));
				const at = { x: width * (0.35 + 0.6 * done), y: height * (0.1 + 0.8 * done) };
				motion.point(toScene(at, { width, height }));
				clearTimeout(scrolled);
				scrolled = setTimeout(() => {
					motion.leave();
					wake();
				}, AFTER_SCROLL_MS);
				wake();
			},
			on,
		);

	const stop = () => {
		listening.abort();
		size.disconnect();
		view.disconnect();
		clearTimeout(scrolled);
		cancelAnimationFrame(frame);
		seen = false;
	};
	// The graphics can be taken away at any time. The picture under the canvas stays.
	canvas.addEventListener("webglcontextlost", stop, on);

	return {
		signal(kind) {
			const strand =
				kind === "push" ? AMBER : Math.floor(Math.random() * (2 * OUTERMOST + 1)) - OUTERMOST;
			motion.signal(strand, kind === "push" ? 1.6 : 0.9);
			wake();
		},
		stop() {
			stop();
			renderer.destroy();
		},
	};
}
