import { Cables } from "./cables";
import { type Engine, frameOf } from "./engine";
import { Pace } from "./pace";
import { AMBER, type Point, STEEL, toPlace, toScene } from "./scene";
import { webgl } from "./webgl";
import { webgpu } from "./webgpu";

/** Beyond two pixels a point nobody sees the difference, and it costs twice as much. */
const SHARPEST = 2;

export type Strands = {
	name: Engine["name"];
	/** Sets them in motion, or stops them where they are. */
	play(on: boolean): void;
	/** Something happened: light runs down the amber strand, or down any other. */
	signal(kind: "push" | "arrival"): void;
	stop(): void;
};

const approach = (from: number, to: number, rate: number, seconds: number) =>
	to + (from - to) * Math.exp(-rate * seconds);

/**
 * Draws the strands on the canvas: with WebGPU where there is one, with WebGL 2 elsewhere.
 * It starts with the still picture and draws only while the canvas is on screen. Null means
 * that neither can. `lost` is called when the graphics go away later, and told whether it is
 * worth asking for them again.
 */
export async function animate(
	canvas: HTMLCanvasElement,
	lost: (again: boolean) => void,
): Promise<Strands | null> {
	const engine = (await webgpu(canvas).catch(() => null)) ?? webgl(canvas);
	if (!engine) return null;

	const cables = new Cables();
	const listening = new AbortController();
	const on = { passive: true, signal: listening.signal };
	const light = matchMedia("(prefers-color-scheme: light)");

	const box = { width: 0, height: 0 };
	/** The canvas's size in the screen's own pixels. */
	const pixels = { width: 0, height: 0 };
	const pace = new Pace();
	let day = false;
	let playing = false;
	let seen = false;
	let frame = 0;
	let last = 0;
	let seconds = 0;

	/** Where the visitor points, and when that was; null when it is elsewhere. */
	let pointer: (Point & { time: number }) | null = null;
	let scrolled = 0;
	const lamp = { u: 0.2, v: 0.4, power: 0 };
	const eye = { side: 0, up: 0 };

	const draw = () => {
		if (box.width) engine.draw(frameOf(box, { ...lamp, ...eye }, day, pace.rays), cables.points);
	};

	/** The lamp and the viewer follow the pointer. Without one they wander by themselves. */
	const move = (passed: number) => {
		seconds += passed;
		const awake = Math.min(1, seconds / 3);
		const target = pointer
			? { ...toPlace(toScene(pointer, box)), power: 1 }
			: {
					u: 0.95 * Math.sin(seconds * 0.37),
					v: 0.6 * Math.sin(seconds * 0.53 + 1),
					power: 0.55 * awake,
				};
		const quick = pointer ? 11 : 1.4;
		lamp.u = approach(lamp.u, target.u, quick, passed);
		lamp.v = approach(lamp.v, target.v, quick, passed);
		lamp.power = approach(lamp.power, target.power, 3, passed);
		const side = pointer ? (pointer.x / box.width) * 2 - 1 : 0.45 * Math.sin(seconds * 0.29);
		const up = pointer ? 1 - (pointer.y / box.height) * 2 : 0.4 * Math.sin(seconds * 0.23);
		eye.side = approach(eye.side, side * awake, 2.6, passed);
		eye.up = approach(eye.up, (up - scrolled * 1.6) * awake, 2.6, passed);
		cables.step(passed);
	};

	const tick = (now: number) => {
		frame = 0;
		const ms = now - last;
		last = now;
		const verdict = pace.judge(ms, pixels.width / box.width);
		if (verdict === "hopeless") return give(false);
		if (verdict === "changed") size();
		move(Math.min(ms / 1000, 0.05));
		draw();
		run();
	};
	const run = () => {
		if (frame || !playing || !seen) return;
		frame = requestAnimationFrame(tick);
	};
	const wake = () => {
		if (!frame) last = performance.now();
		run();
	};

	const size = () => {
		const width = Math.max(1, Math.round(pixels.width * pace.scale));
		const height = Math.max(1, Math.round(pixels.height * pace.scale));
		if (canvas.width !== width || canvas.height !== height) engine.resize(width, height);
	};
	// The screen's own pixels, so that nothing is scaled and every edge is sharp, also where
	// a point isn't a whole number of them.
	const sizes = new ResizeObserver(([entry]) => {
		if (!entry) return;
		const { width, height } = entry.contentRect;
		const [real] = entry.devicePixelContentBoxSize ?? [];
		const ratio = devicePixelRatio;
		Object.assign(box, { width, height });
		const whole = { width: Math.round(width * ratio), height: Math.round(height * ratio) };
		// Under a browser's phone emulation the size in real pixels can be another screen's.
		const plausible = real && Math.abs(real.inlineSize - whole.width) < 4;
		pixels.width = plausible ? real.inlineSize : whole.width;
		pixels.height = plausible ? real.blockSize : whole.height;
		pace.scale = Math.min(pace.scale, SHARPEST / ratio);
		size();
		// Resizing empties the canvas, and this still runs before the browser paints.
		draw();
	});
	try {
		sizes.observe(canvas, { box: "device-pixel-content-box" });
	} catch {
		sizes.observe(canvas);
	}
	const views = new IntersectionObserver(([entry]) => {
		seen = entry?.isIntersecting ?? false;
		wake();
	});
	views.observe(canvas);

	const theme = () => {
		day = getComputedStyle(document.documentElement).colorScheme === "light";
		draw();
	};
	const themes = new MutationObserver(theme);
	themes.observe(document.documentElement, { attributeFilter: ["data-theme"] });
	light.addEventListener("change", theme, on);
	theme();

	const leave = () => {
		pointer = null;
		cables.point(null);
	};
	const point = (event: PointerEvent) => {
		if (!playing || !seen) return null;
		const { left, top, width, height } = canvas.getBoundingClientRect();
		const at = { x: event.clientX - left, y: event.clientY - top, time: event.timeStamp };
		if (at.y > height || at.y < 0 || at.x > width) {
			leave();
			return null;
		}
		const place = toPlace(toScene(at, box));
		cables.point(place, pointer ? (at.time - pointer.time) / 1000 : undefined);
		pointer = at;
		return place;
	};
	window.addEventListener("pointermove", point, on);
	window.addEventListener(
		"pointerdown",
		(event) => {
			const place = point(event);
			if (place) cables.pluck(place);
		},
		on,
	);
	// A finger that lifts, or starts to scroll the page, no longer points at anything.
	window.addEventListener("pointercancel", leave, on);
	window.addEventListener("pointerup", (event) => event.pointerType !== "mouse" && leave(), on);
	document.documentElement.addEventListener("pointerleave", leave, on);
	window.addEventListener(
		"scroll",
		() => {
			if (seen) scrolled = Math.min(1, Math.max(0, scrollY / (box.height || 1)));
		},
		on,
	);

	const stop = () => {
		listening.abort();
		for (const observer of [sizes, views, themes]) observer.disconnect();
		cancelAnimationFrame(frame);
		playing = false;
		engine.destroy();
	};
	const give = (again: boolean) => {
		stop();
		lost(again);
	};
	engine.lost.then(() => {
		if (!listening.signal.aborted) give(true);
	});

	return {
		name: engine.name,
		play(on) {
			playing = on;
			if (on) return wake();
			leave();
			cancelAnimationFrame(frame);
			frame = 0;
		},
		signal(kind) {
			if (!playing) return;
			if (kind === "push") cables.signal(AMBER, 1);
			else cables.signal(Math.floor(Math.random() * STEEL), 0.7);
		},
		stop,
	};
}
