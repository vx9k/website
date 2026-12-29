import { describe, expect, it } from "vitest";
import { Motion } from "@/lib/strands/motion";
import { AMBER, pictureIn, strandAt, tones, toScene } from "@/lib/strands/scene";
import { PULSES } from "@/lib/strands/shaders";

const FRAME = 1 / 60;
/** Runs until nothing moves, and says how many seconds that took. */
function settle(motion: Motion): number {
	for (let i = 1; i < 60 * 20; i++) if (!motion.step(FRAME)) return i * FRAME;
	return Number.POSITIVE_INFINITY;
}
const settled = () => {
	const motion = new Motion();
	settle(motion);
	return motion;
};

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

	it("knows which strand is under a point", () => {
		// Both read off the render: the amber strand near the middle, and the bare lower right.
		const box = { width: 1440, height: 792 };
		expect(strandAt(toScene({ x: 985, y: 380 }, box))?.strand).toBe(AMBER);
		expect(strandAt(toScene({ x: 1400, y: 760 }, box))).toBeNull();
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

describe("motion", () => {
	it("opens with one pass of the lamp and is still in under five seconds", () => {
		expect(settle(new Motion())).toBeLessThan(5);
	});

	it("follows the pointer, stops when it stops, and goes out when it leaves", () => {
		const motion = settled();
		motion.point({ x: 0.5, y: 0.2 });
		expect(settle(motion)).toBeLessThan(3);
		expect(motion.now().lamp).toEqual({ x: 0.5, y: 0.2, power: 1 });
		motion.leave();
		settle(motion);
		expect(motion.now().lamp.power).toBe(0);
	});

	it("sends one pulse each way when the pointer comes onto a strand, not while it stays", () => {
		const motion = settled();
		motion.point({ x: 0.4, y: 0 });
		motion.point({ x: 0.401, y: 0 });
		expect(motion.now().pulses.map((p) => p.direction)).toEqual([1, -1]);
	});

	it("never runs more pulses than the shader takes", () => {
		const motion = settled();
		for (let i = 0; i < 40; i++) motion.signal(0, 1);
		expect(motion.now().pulses).toHaveLength(PULSES);
		expect(settle(motion)).toBeLessThan(5);
	});
});
