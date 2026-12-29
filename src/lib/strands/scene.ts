// The home page's strands, as art/render.cpp (scene 0) places them. The shader and the
// pointer both need them, and they must lie exactly on the rendered picture.

const ASPECT = 16 / 9;
const EYE = [-0.6, -0.9, 6.2] as const;
const TURN = 0.6;
const CENTRE = [0.78, -0.02] as const;
/** Where the strands' tops are, about; enough to tell which one the pointer is on. */
const TOP = 0.2;

/** Strands are numbered from -7 to 7; the amber one, which changes lanes, has its own number. */
export const OUTERMOST = 7;
export const AMBER = 20;

export type Size = { width: number; height: number };
export type Point = { x: number; y: number };
/** A place on a strand: which one, and how far along it. */
export type Place = { strand: number; along: number };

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

const smoothstep = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** The strand under a point on the ground, or null beside them. */
export function strandAt(point: Point): Place | null {
	// From the ground up towards the eye, to the height of the strands.
	const up = TOP / EYE[2];
	const x = point.x + (EYE[0] - point.x) * up - CENTRE[0];
	const y = point.y + (EYE[1] - point.y) * up - CENTRE[1];
	const along = Math.cos(TURN) * x + Math.sin(TURN) * y;
	const across = Math.cos(TURN) * y - Math.sin(TURN) * x;
	const gap = 0.118 + 0.028 * along;
	const lane = (across - 0.34 * Math.sin(along * 1.25 + 0.5)) / gap;
	if (Math.abs(lane - (-3 + 6 * smoothstep(-1.05, 0.95, along))) < 0.5)
		return { strand: AMBER, along };
	const strand = Math.round(lane) + 0;
	return Math.abs(strand) <= OUTERMOST ? { strand, along } : null;
}

/** How bright each strand's steel is, from the renderer's own hash. */
export function tones(): number[] {
	return Array.from({ length: 2 * OUTERMOST + 1 }, (_, m) => {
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
