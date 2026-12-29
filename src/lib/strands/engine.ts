import { CENTRE, EYE, type Place, pictureIn, type Size, tones, turned } from "./scene";
import { FRAME, FRAME_SIZE } from "./shading";

/** What draws the strands: WebGPU or WebGL 2. */
export type Engine = {
	name: "webgpu" | "webgl2";
	resize(width: number, height: number): void;
	draw(frame: Float32Array<ArrayBuffer>, points: Float32Array<ArrayBuffer>): void;
	destroy(): void;
	/** Resolves when the graphics are taken away, also by `destroy`. */
	lost: Promise<unknown>;
};

export type Look = Place & {
	/** The visitor's lamp, from 0 to 1. */
	power: number;
	/** How far the viewer has moved to the side and up, from -1 to 1. */
	side: number;
	up: number;
};

type Colour = readonly [number, number, number];
const linear = (hex: number): Colour => {
	const part = (shift: number) => (((hex >> shift) & 255) / 255) ** 2.2;
	return [part(16), part(8), part(0)];
};

// The metals, the ground and the studio of art/render.cpp, by night and by day. `lamp` is
// how strongly the lamp lights the ground, and `exposure` how the film is developed.
const NIGHT = {
	dark: linear(0x3a4753),
	bright: linear(0xcfdae4),
	ground: linear(0x1b2026),
	sky: [0.05, 0.06, 0.072] as Colour,
	lamp: 6,
	exposure: 1.15,
};
const DAY = {
	dark: linear(0x8c9cab),
	bright: linear(0x33414e),
	ground: linear(0xe3e8ed),
	sky: [0.62, 0.66, 0.71] as Colour,
	lamp: 6.5,
	exposure: 0.8,
};
const AMBER = linear(0xffa62b);

/** Everything the shaders need to know about one frame. */
export function frameOf(
	box: Size,
	look: Look,
	day: boolean,
	rays: number,
): Float32Array<ArrayBuffer> {
	const frame = new Float32Array(FRAME_SIZE * 4);
	const set = (place: number, ...values: number[]) => frame.set(values, place * 4);
	const colours = day ? DAY : NIGHT;
	const picture = pictureIn(box);
	const eye = turned(EYE[0] + look.side * 1.5, EYE[1] + look.up * 1.1);
	// The screen stands still on the ground, so the viewer looks through it as a window.
	const middle = {
		x: (2 * picture.left + picture.width) / box.width - 1,
		y: 1 - (2 * picture.top + picture.height) / box.height,
	};
	const scale = { x: picture.width / box.width / (16 / 9), y: picture.height / box.height };
	const centre = turned(CENTRE[0], CENTRE[1]);
	set(FRAME.eye, eye.u - centre.u, eye.v - centre.v, EYE[2], rays);
	set(FRAME.view, scale.x, scale.y, middle.x + CENTRE[0] * scale.x, middle.y + CENTRE[1] * scale.y);
	set(FRAME.lamp, look.u, look.v, 0.62, look.power);
	set(FRAME.dark, ...colours.dark, colours.lamp);
	set(FRAME.bright, ...colours.bright, 0);
	set(FRAME.amber, ...AMBER, colours.exposure);
	set(FRAME.ground, ...colours.ground, 0);
	set(FRAME.sky, ...colours.sky, day ? 1 : 0);
	set(FRAME.tones, ...tones());
	return frame;
}
