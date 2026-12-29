// The home page's strands: where they lie, and how the picture of them fits its box. They
// start out exactly as art/render.cpp (scene 0) drew them, so the live picture can take
// over from the still one without a jump.
//
// `u` runs along the strands and `v` across them; `z` comes towards the viewer.

const ASPECT = 16 / 9;
export const TURN = 0.6;
export const CENTRE = [0.78, -0.02] as const;
export const EYE = [-0.6, -0.9, 6.2] as const;

/** Fifteen steel strands, and after them the amber one, which changes lanes. */
export const STEEL = 15;
export const AMBER = STEEL;
export const STRANDS = STEEL + 1;
/** The lane of the first strand; lane 0 is in the middle. */
const FIRST_LANE = -7;

/** Every strand is a line of points from FROM to TO, past both ends of the picture. */
export const POINTS = 224;
export const FROM = -2.95;
export const TO = 1.85;
export const STEP = (TO - FROM) / (POINTS - 1);
/** For each point: v, z, radius and glow. */
export const FIELDS = 4;

export type Size = { width: number; height: number };
export type Point = { x: number; y: number };
/** A place among the strands. */
export type Place = { u: number; v: number };

/** The picture in its box, as `background: 70% center / cover` in globals.css puts it. */
export function pictureIn(box: Size): Size & { left: number; top: number } {
	const height = Math.max(box.height, box.width / ASPECT);
	const width = height * ASPECT;
	return { width, height, left: (box.width - width) * 0.7, top: (box.height - height) * 0.5 };
}

/** A point in the box, on the scene's ground: y goes up, from -1 to 1 over the picture. */
export function toScene(point: Point, box: Size): Point {
	const picture = pictureIn(box);
	return {
		x: ((point.x - picture.left) / picture.width - 0.5) * 2 * ASPECT,
		y: (0.5 - (point.y - picture.top) / picture.height) * 2,
	};
}

/** Turns a direction in the scene so that it goes along and across the strands. */
export const turned = (x: number, y: number): Place => ({
	u: Math.cos(TURN) * x + Math.sin(TURN) * y,
	v: Math.cos(TURN) * y - Math.sin(TURN) * x,
});
export const toPlace = ({ x, y }: Point): Place => turned(x - CENTRE[0], y - CENTRE[1]);

const smoothstep = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** How far apart the strands are; they fan out along their length. */
export const gapAt = (u: number) => 0.118 + 0.028 * u;
export const laneOf = (strand: number) => FIRST_LANE + strand;

/**
 * Where a strand lies when nothing pushes it, written to `out` at `at`. `life` goes from 0,
 * the still picture, to 1: then a slow swell runs through the strands like wind over grass,
 * the whole bundle sways, and the amber strand changes lanes a little earlier or later.
 */
export function rest(
	strand: number,
	u: number,
	seconds: number,
	life: number,
	out: Float32Array,
	at: number,
): void {
	const gap = gapAt(u);
	const sway =
		life *
		(0.055 * Math.sin(u * 0.85 - seconds * 0.42) + 0.022 * Math.sin(u * 2.1 + seconds * 0.61));
	const middle = 0.34 * Math.sin(u * 1.25 + 0.5) + sway;
	const swell = (lane: number) => {
		const wave = 0.5 + 0.5 * Math.sin(u * 1.9 + lane * 0.46 - seconds * 0.95);
		const slow = 0.5 + 0.5 * Math.sin(u * 0.7 - lane * 0.21 + seconds * 0.45);
		return life * gap * (0.95 * wave * wave * slow + 0.12 * slow);
	};
	// The strands draw together and apart as the swell passes.
	const breath = (lane: number) =>
		life * gap * 0.3 * Math.sin(u * 1.5 + lane * 0.38 - seconds * 0.8);
	if (strand !== AMBER) {
		const lane = laneOf(strand);
		const radius = gap * 0.43;
		out[at] = middle + lane * gap + breath(lane);
		out[at + 1] = radius * 1.02 + 0.012 * Math.sin(u * 2.1 + lane * 1.7) + swell(lane);
		out[at + 2] = radius;
		return;
	}
	const shift = u - life * 0.34 * Math.sin(seconds * 0.19);
	const lane = -3 + 6 * smoothstep(-1.05, 0.95, shift);
	// The still picture lets it down near its ends. Where the lanes drift that would show, so
	// in motion it stays on top for as long as it is in the picture.
	const lying = smoothstep(-1.45, -0.75, u) * (1 - smoothstep(0.65, 1.35, u));
	const lifted = smoothstep(-1.8, -1.3, u) * (1 - smoothstep(1.1, 1.6, u));
	const over = lying + life * (lifted * 1.16 - lying);
	out[at] = middle + lane * gap + breath(lane);
	// Over the others it has to stay clear of the higher of the two it lies between. It
	// passes from one pair to the next smoothly, or it would have a crease there.
	const [a, b] = [swell(lane - 0.6), swell(lane + 0.6)];
	const lift = (a + b + Math.hypot(a - b, life * gap * 0.1)) / 2;
	out[at + 1] = gap * (0.5 + 0.86 * over) + lift;
	out[at + 2] = gap * 0.48;
}

/** How bright each strand's steel is, from the renderer's own hash. */
export function tones(): number[] {
	return Array.from({ length: STEEL }, (_, m) => {
		let state = (Math.imul(m, 73856093) ^ Math.imul(3, 19349663)) >>> 0;
		let word = 0;
		for (let i = 0; i < 3; i++) {
			state = (Math.imul(state, 747796405) + 2891336453) >>> 0;
			word = Math.imul((state >>> ((state >>> 28) + 4)) ^ state, 277803737) >>> 0;
			word = ((word >>> 22) ^ word) >>> 0;
		}
		const h = (word >>> 8) / 16777216;
		return h * h * 0.9 + 0.06;
	});
}
