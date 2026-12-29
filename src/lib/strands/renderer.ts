import { type Place, type Point, pictureIn, type Size, tones } from "./scene";
import { LIGHT, PULSES, SURFACE, VERTEX } from "./shaders";

/** Sharper than this costs a phone more than it shows. */
const MAX_SCALE = 1.5;
const MAX_WIDTH = 2200;

export type Lamp = Point & { power: number };
export type Pulse = Place & { direction: 1 | -1; power: number };

export type Renderer = {
	resize(box: Size): void;
	draw(lamp: Lamp, pulses: Pulse[], day: boolean): void;
	destroy(): void;
};

const linear = (hex: number) =>
	[16, 8, 0].map((shift) => (((hex >> shift) & 255) / 255) ** 2.2) as [number, number, number];

// The steels of art/render.cpp, by night. By day the strands are dark steel on a pale
// ground, and light on them has to be stronger than their own colour to show.
const NIGHT = { dark: linear(0x3a4753), bright: linear(0xcfdae4), amber: linear(0xffa62b) };
const DAY = { dark: linear(0x9fb0bf), bright: linear(0xdfe8ef), amber: linear(0xffc05a) };

function program(gl: WebGL2RenderingContext, fragment: string): WebGLProgram {
	const made = gl.createProgram();
	for (const [type, source] of [
		[gl.VERTEX_SHADER, VERTEX],
		[gl.FRAGMENT_SHADER, fragment],
	] as const) {
		const shader = gl.createShader(type);
		if (!shader) throw new Error("No shader");
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(made, shader);
		gl.deleteShader(shader);
	}
	gl.linkProgram(made);
	if (!gl.getProgramParameter(made, gl.LINK_STATUS))
		throw new Error(gl.getProgramInfoLog(made) ?? "The shaders don't link");
	return made;
}

/** Draws the light on the strands, or returns null where the graphics can't. */
export function createRenderer(canvas: HTMLCanvasElement): Renderer | null {
	const gl = canvas.getContext("webgl2", {
		antialias: false,
		depth: false,
		powerPreference: "low-power",
		// Software rendering would make the page slower, not livelier.
		failIfMajorPerformanceCaveat: true,
	});
	if (!gl?.getExtension("EXT_color_buffer_float")) return null;

	const surface = program(gl, SURFACE);
	const light = program(gl, LIGHT);
	// biome-ignore lint/correctness/useHookAtTopLevel: WebGL's name for it, not a React hook.
	const run = (which: WebGLProgram) => gl.useProgram(which);
	const at = (from: WebGLProgram, name: string) => gl.getUniformLocation(from, name);
	const uniforms = {
		lamp: at(light, "lamp"),
		pulses: at(light, "pulses"),
		dark: at(light, "dark"),
		bright: at(light, "bright"),
		amber: at(light, "amber"),
	};
	run(light);
	gl.uniform1fv(at(light, "tones"), tones());

	const texture = gl.createTexture();
	const frame = gl.createFramebuffer();
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
	const moving = new Float32Array(PULSES * 4);

	return {
		resize(box) {
			const scale = Math.min(devicePixelRatio, MAX_SCALE, MAX_WIDTH / box.width);
			const width = Math.max(1, Math.round(box.width * scale));
			const height = Math.max(1, Math.round(box.height * scale));
			canvas.width = width;
			canvas.height = height;
			gl.viewport(0, 0, width, height);
			const picture = pictureIn({ width, height });
			const place = [
				picture.left,
				height - picture.top - picture.height,
				picture.width,
				picture.height,
			] as const;
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
			gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
			run(surface);
			gl.uniform4f(at(surface, "picture"), ...place);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			run(light);
			gl.uniform4f(at(light, "picture"), ...place);
		},
		draw(lamp, pulses, day) {
			const steel = day ? DAY : NIGHT;
			gl.uniform3f(uniforms.dark, ...steel.dark);
			gl.uniform3f(uniforms.bright, ...steel.bright);
			gl.uniform3f(uniforms.amber, ...steel.amber);
			gl.uniform3f(uniforms.lamp, lamp.x, lamp.y, lamp.power);
			moving.fill(0);
			pulses.slice(0, PULSES).forEach((p, i) => {
				moving.set([p.strand, p.along, p.direction, p.power], i * 4);
			});
			gl.uniform4fv(uniforms.pulses, moving);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		destroy() {
			gl.getExtension("WEBGL_lose_context")?.loseContext();
		},
	};
}
