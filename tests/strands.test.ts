import { describe, expect, it } from "vitest";
import { Cables } from "@/lib/strands/cables";
import { Pace, RAYS } from "@/lib/strands/pace";
import {
	AMBER,
	FIELDS,
	FROM,
	POINTS,
	pictureIn,
	rest,
	STEEL,
	STEP,
	STRANDS,
	tones,
	toPlace,
	toScene,
} from "@/lib/strands/scene";
import { SHADING, toWgsl } from "@/lib/strands/shading";

const FRAME = 1 / 60;
const run = (cables: Cables, seconds: number, each?: (second: number) => void) => {
	for (let i = 0; i < seconds * 60; i++) {
		each?.(i * FRAME);
		cables.step(FRAME);
	}
};
const steady = () => new Cables(() => 0.5);
/** Middle, height, radius and glow of one point. */
const at = (points: Float32Array, strand: number, k: number) => {
	const i = (strand * POINTS + k) * FIELDS;
	const [v = 0, z = 0, radius = 0, glow = 0] = points.subarray(i, i + FIELDS);
	return { v, z, radius, glow };
};
/** How far two strands sink into each other at one point, as a part of their radii. */
const overlap = (points: Float32Array, a: number, b: number, k: number) => {
	const [p, q] = [at(points, a, k), at(points, b, k)];
	return 1 - Math.hypot(p.v - q.v, p.z - q.z) / (p.radius + q.radius);
};
const furthest = (a: Float32Array, b: Float32Array) =>
	a.reduce((most, x, i) => (i % FIELDS < 2 ? Math.max(most, Math.abs(x - (b[i] ?? 0))) : most), 0);

describe("the strands' place on the picture", () => {
	it("covers the box as the stylesheet does", () => {
		for (const box of [
			{ width: 1440, height: 792 },
			{ width: 390, height: 743 },
			{ width: 2560, height: 820 },
		]) {
			const p = pictureIn(box);
			expect(p.width / p.height).toBeCloseTo(16 / 9);
			expect(p.left).toBeLessThanOrEqual(0);
			expect(p.top).toBeLessThanOrEqual(0);
			expect(p.left + p.width).toBeGreaterThanOrEqual(box.width - 1e-6);
			expect(p.top + p.height).toBeGreaterThanOrEqual(box.height - 1e-6);
		}
	});

	it("puts the picture's middle at the scene's", () => {
		const { x, y } = toScene({ x: 960, y: 540 }, { width: 1920, height: 1080 });
		expect(x).toBeCloseTo(0);
		expect(y).toBeCloseTo(0);
	});

	it("starts as the still picture, and knows which strand is under a point", () => {
		// Both read off the render: the amber strand near the middle, and the bare lower right.
		const box = { width: 1440, height: 792 };
		expect(steady().at(toPlace(toScene({ x: 985, y: 380 }, box)))).toBe(AMBER);
		expect(steady().at(toPlace(toScene({ x: 1400, y: 760 }, box)))).toBe(-1);
	});

	it("gives each strand the renderer's own shade of steel", () => {
		// Printed by the C++ in art/render.cpp.
		expect(
			tones()
				.map((t) => t.toFixed(4))
				.join(" "),
		).toBe(
			"0.8477 0.1149 0.3630 0.1631 0.1570 0.0792 0.1522 0.5961 0.1723 0.0988 0.0623 0.2606 0.1261 0.0691 0.0645",
		);
	});
});

// They work out seconds of motion, which takes a busy computer a while.
describe("the strands in motion", { timeout: 30_000 }, () => {
	it("never pass through each other by themselves, nor does the amber one crease", () => {
		const points = new Float32Array(STRANDS * POINTS * FIELDS);
		let [deepest, sharpest] = [0, 0];
		for (let second = 0; second < 90; second += 1.3) {
			for (let s = 0; s < STRANDS; s++)
				for (let k = 0; k < POINTS; k++)
					rest(s, FROM + k * STEP, second, 1, points, (s * POINTS + k) * FIELDS);
			// These points lie in the picture; beyond them the amber strand goes down.
			for (let k = 78; k < 184; k++) {
				for (let s = 0; s < STEEL; s++) {
					deepest = Math.max(deepest, overlap(points, AMBER, s, k));
					if (s > 0) deepest = Math.max(deepest, overlap(points, s - 1, s, k));
				}
				const [a = 0, b = 0, c = 0] = [k - 1, k, k + 1].map((i) => at(points, AMBER, i).z);
				sharpest = Math.max(sharpest, Math.abs(a - 2 * b + c));
			}
		}
		expect(deepest).toBeLessThan(0.02);
		expect(sharpest).toBeLessThan(0.002);
	});

	it("give way to the pointer, push each other, and find their way back", () => {
		const [touched, untouched] = [steady(), steady()];
		run(touched, 3, (t) => touched.point({ u: 0, v: 0.8 * Math.sin(t * 4) }, FRAME));
		run(untouched, 3);
		expect(furthest(touched.points, untouched.points)).toBeGreaterThan(0.02);
		let deepest = 0;
		for (let k = 78; k < 184; k++)
			for (let s = 0; s < STEEL - 1; s++)
				deepest = Math.max(deepest, overlap(touched.points, s, s + 1, k));
		expect(deepest).toBeLessThan(0.15);
		touched.point(null);
		run(touched, 6);
		run(untouched, 6);
		expect(furthest(touched.points, untouched.points)).toBeLessThan(0.001);
	});

	it("stay whole whatever the pointer does", () => {
		const cables = steady();
		const place = (t: number) => ({ u: 9 * Math.sin(t * 97), v: 7 * Math.sin(t * 131) });
		run(cables, 5, (t) => {
			cables.point(place(t), 0);
			cables.pluck({ u: 0.3 * Math.sin(t * 50), v: Math.sin(t * 70) });
			cables.signal(AMBER, 1);
		});
		expect(cables.points.every((x) => Number.isFinite(x) && Math.abs(x) < 3)).toBe(true);
	});

	it("carry on from where they were after a pause", () => {
		const [paused, other] = [steady(), steady()];
		run(paused, 2);
		run(other, 2);
		paused.step(60);
		other.step(0.05);
		expect(furthest(paused.points, other.points)).toBeLessThan(1e-6);
	});

	it("carry a push along the amber strand", () => {
		const cables = steady();
		cables.signal(AMBER, 1);
		const brightest = () => {
			let [best, where] = [0, 0];
			for (let k = 0; k < POINTS; k++) {
				const { glow } = at(cables.points, AMBER, k);
				if (glow > best) [best, where] = [glow, k];
			}
			return { best, where };
		};
		run(cables, 0.5);
		const early = brightest();
		run(cables, 1);
		expect(early.best).toBeGreaterThan(0.5);
		expect(brightest().where).toBeGreaterThan(early.where + 60);
	});
});

describe("the pace", () => {
	/** Shows frames until it stops changing its mind; `cost` says how long one takes. */
	const judged = (density: number, cost: (pixels: number, rays: number) => number) => {
		const pace = new Pace();
		for (let i = 0; i < 2000; i++)
			if (pace.judge(cost((density * pace.scale) ** 2, pace.rays), density) === "hopeless")
				return "hopeless";
		return { rays: pace.rays, scale: pace.scale };
	};

	const everything = { rays: RAYS, scale: 1 };

	it("does everything where the graphics keep up", () => {
		expect(judged(2, () => 16.7)).toEqual(everything);
	});
	it("follows fewer rays where they don't, and stays as sharp", () => {
		expect(judged(2, (pixels, rays) => pixels * rays * 1.5)).toEqual({ rays: 3, scale: 1 });
	});
	it("then draws fewer pixels, but never less than one to a point", () => {
		for (const cost of [6, 12, 20]) {
			const { rays, scale } = judged(2, (pixels) => cost * 2 * pixels) as typeof everything;
			expect(rays).toBe(3);
			expect(scale).toBeLessThan(0.8);
			expect(scale).toBeGreaterThanOrEqual(0.5);
		}
	});
	it("goes back to everything where less doesn't help", () => {
		expect(judged(3, () => 33.3)).toEqual(everything);
		expect(judged(1, () => 33.3)).toEqual(everything);
	});
	it("gives up where it would only stutter", () => {
		expect(judged(1, () => 120)).toBe("hopeless");
		expect(judged(2, () => 120)).toBe("hopeless");
	});
	it("doesn't take a hidden tab for a slow frame, but does take many", () => {
		let frame = 0;
		expect(judged(1, () => (frame++ % 9 ? 16.7 : 5000))).toEqual(everything);
		expect(judged(1, () => 5000)).toBe("hopeless");
	});
});

describe("the shading in WebGPU's language", () => {
	const wgsl = toWgsl(SHADING);
	it("leaves nothing of GLSL behind", () => {
		expect(wgsl).not.toMatch(/\b(vec[234]\(|float\b|int\b)/);
		expect(wgsl).not.toMatch(/^\s*(vec[234]|float|int) /m);
		expect(SHADING.match(/^\w+ \w+\(.*\{$/gm)?.length).toBe(wgsl.match(/^fn /gm)?.length);
	});
	it("gives every variable its type", () => {
		expect(wgsl).toContain("fn covered(to: vec2f, way: vec2f, radius: f32, soft: f32) -> f32 {");
		expect(wgsl).toContain("for (var i: i32 = 0; i < i32(rays); i++)");
		expect(wgsl).toMatch(/const LAMP: vec3f = vec3f\(/);
	});
});
