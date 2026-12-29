import type { Engine } from "./engine";
import { FROM, POINTS, STEP, STRANDS } from "./scene";
import { FRAME_SIZE, SHADING, SIDES } from "./shading";
import { tubeIndices } from "./tubes";

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec4 frame[${FRAME_SIZE}];
uniform sampler2D points;
vec4 pointAt(int strand, int k) { return texelFetch(points, ivec2(k, strand), 0); }
vec4 equal4(int i) { return vec4(equal(ivec4(0, 1, 2, 3), ivec4(i))); }
${SHADING}`;

const STRAND_VERTEX = `${HEAD}
centroid out vec3 place;
centroid out vec3 normal;
centroid out vec3 tangent;
flat out int strand;
void main() {
	int k = gl_VertexID / ${SIDES + 1};
	float turn = float(gl_VertexID % ${SIDES + 1}) * ${((2 * Math.PI) / SIDES).toFixed(8)};
	vec4 s = pointAt(gl_InstanceID, k);
	tangent = alongStrand(gl_InstanceID, k);
	vec3 across = normalize(vec3(-tangent.y, tangent.x, 0.));
	normal = across * cos(turn) + cross(tangent, across) * sin(turn);
	place = vec3(${FROM.toFixed(6)} + float(k) * ${STEP.toFixed(8)}, s.x, s.y) + normal * s.z;
	strand = gl_InstanceID;
	vec4 at = onScreen(place);
	gl_Position = vec4(at.xy, at.z * 2. - at.w, at.w);
}`;
const STRAND_FRAGMENT = `${HEAD}
centroid in vec3 place;
centroid in vec3 normal;
centroid in vec3 tangent;
flat in int strand;
out vec4 colour;
void main() { colour = developed(strandColour(place, normal, tangent, strand), gl_FragCoord.xy); }`;

const GROUND_VERTEX = `${HEAD}
out vec3 place;
void main() {
	vec2 at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.;
	place = onGround(at);
	gl_Position = vec4(at, 1., 1.);
}`;
const GROUND_FRAGMENT = `${HEAD}
in vec3 place;
out vec4 colour;
void main() { colour = developed(groundColour(place), gl_FragCoord.xy); }`;

function link(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram {
	const program = gl.createProgram();
	for (const [type, source] of [
		[gl.VERTEX_SHADER, vertex],
		[gl.FRAGMENT_SHADER, fragment],
	] as const) {
		const shader = gl.createShader(type);
		if (!shader) throw new Error("No shader");
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
			throw new Error(gl.getShaderInfoLog(shader) ?? "A shader doesn't compile");
	}
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS))
		throw new Error(gl.getProgramInfoLog(program) ?? "The shaders don't fit together");
	return program;
}

/** Drawn by the processor, the strands would freeze the page instead of bringing it to life. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;
function inSoftware(gl: WebGL2RenderingContext): boolean {
	const info = gl.getExtension("WEBGL_debug_renderer_info");
	return SOFTWARE.test(String(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)));
}

/** The strands through WebGL 2, or null where there is none worth having. */
export function webgl(canvas: HTMLCanvasElement): Engine | null {
	const gl = canvas.getContext("webgl2", {
		alpha: false,
		antialias: true,
		powerPreference: "high-performance",
		// Not every browser heeds this, so the name is checked as well.
		failIfMajorPerformanceCaveat: true,
	});
	if (!gl || inSoftware(gl)) return null;

	const strands = link(gl, STRAND_VERTEX, STRAND_FRAGMENT);
	const ground = link(gl, GROUND_VERTEX, GROUND_FRAGMENT);
	const places = [strands, ground].map((program) => gl.getUniformLocation(program, "frame"));
	const run = (program: WebGLProgram) => gl.useProgram(program);

	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, POINTS, STRANDS);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

	const indices = tubeIndices();
	gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
	gl.enable(gl.DEPTH_TEST);
	gl.depthFunc(gl.LEQUAL);
	gl.enable(gl.CULL_FACE);

	return {
		name: "webgl2",
		resize(width, height) {
			canvas.width = width;
			canvas.height = height;
			gl.viewport(0, 0, width, height);
		},
		draw(frame, points) {
			gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, POINTS, STRANDS, gl.RGBA, gl.FLOAT, points);
			gl.clear(gl.DEPTH_BUFFER_BIT);
			run(strands);
			gl.uniform4fv(places[0] ?? null, frame);
			gl.enable(gl.CULL_FACE);
			gl.drawElementsInstanced(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0, STRANDS);
			// The ground last: only where no strand is, since it costs the most.
			run(ground);
			gl.uniform4fv(places[1] ?? null, frame);
			gl.disable(gl.CULL_FACE);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		lost: new Promise((resolve) => {
			canvas.addEventListener("webglcontextlost", resolve, { once: true });
		}),
		destroy() {
			gl.getExtension("WEBGL_lose_context")?.loseContext();
		},
	};
}
