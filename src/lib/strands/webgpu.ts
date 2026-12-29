import type { Engine } from "./engine";
import { FROM, POINTS, STEP, STRANDS } from "./scene";
import { FRAME_SIZE, SHADING, SIDES, toWgsl } from "./shading";
import { tubeIndices } from "./tubes";

const SAMPLES = 4;

const CODE = `
@group(0) @binding(0) var<uniform> frame: array<vec4f, ${FRAME_SIZE}>;
@group(0) @binding(1) var<storage, read> points: array<vec4f>;
fn pointAt(strand: i32, k: i32) -> vec4f { return points[strand * ${POINTS} + k]; }
fn equal4(i: i32) -> vec4f { return select(vec4f(0.), vec4f(1.), vec4i(0, 1, 2, 3) == vec4i(i)); }
${toWgsl(SHADING)}

struct Seen {
	@builtin(position) at: vec4f,
	@location(0) @interpolate(perspective, centroid) place: vec3f,
	@location(1) @interpolate(perspective, centroid) normal: vec3f,
	@location(2) @interpolate(perspective, centroid) tangent: vec3f,
	@location(3) @interpolate(flat) strand: i32,
}

@vertex fn strandVertex(@builtin(vertex_index) index: u32, @builtin(instance_index) which: u32) -> Seen {
	let k = i32(index / ${SIDES + 1});
	let turn = f32(index % ${SIDES + 1}) * ${((2 * Math.PI) / SIDES).toFixed(8)};
	let s = pointAt(i32(which), k);
	var seen: Seen;
	seen.tangent = alongStrand(i32(which), k);
	let across = normalize(vec3f(-seen.tangent.y, seen.tangent.x, 0.));
	seen.normal = across * cos(turn) + cross(seen.tangent, across) * sin(turn);
	seen.place = vec3f(${FROM.toFixed(6)} + f32(k) * ${STEP.toFixed(8)}, s.x, s.y) + seen.normal * s.z;
	seen.strand = i32(which);
	seen.at = onScreen(seen.place);
	return seen;
}
@fragment fn strandFragment(seen: Seen) -> @location(0) vec4f {
	return developed(strandColour(seen.place, seen.normal, seen.tangent, seen.strand), seen.at.xy);
}

struct Ground {
	@builtin(position) at: vec4f,
	@location(0) place: vec3f,
}
@vertex fn groundVertex(@builtin(vertex_index) index: u32) -> Ground {
	let at = vec2f(f32(index & 1), f32(index >> 1)) * 4. - 1.;
	return Ground(vec4f(at, 1., 1.), onGround(at));
}
@fragment fn groundFragment(ground: Ground) -> @location(0) vec4f {
	return developed(groundColour(ground.place), ground.at.xy);
}`;

/** The strands through WebGPU, or null where there is none worth having. */
export async function webgpu(canvas: HTMLCanvasElement): Promise<Engine | null> {
	const adapter = await navigator.gpu?.requestAdapter({ powerPreference: "high-performance" });
	if (!adapter || adapter.info.isFallbackAdapter) return null;
	const device = await adapter.requestDevice();
	const module = device.createShaderModule({ code: CODE });
	const format = navigator.gpu.getPreferredCanvasFormat();
	const bindings = device.createBindGroupLayout({
		entries: [
			{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: {} },
			{
				binding: 1,
				visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
				buffer: { type: "read-only-storage" },
			},
		],
	});
	const layout = device.createPipelineLayout({ bindGroupLayouts: [bindings] });
	const pipeline = (name: "strand" | "ground", cullMode: GPUCullMode) =>
		device.createRenderPipelineAsync({
			layout,
			vertex: { module, entryPoint: `${name}Vertex` },
			fragment: { module, entryPoint: `${name}Fragment`, targets: [{ format }] },
			primitive: { cullMode },
			multisample: { count: SAMPLES },
			depthStencil: {
				format: "depth24plus",
				depthWriteEnabled: name === "strand",
				depthCompare: "less-equal",
			},
		});
	// Until here nothing has touched the canvas, so WebGL can still have it if this fails.
	const [strands, ground] = await Promise.all([
		pipeline("strand", "back"),
		pipeline("ground", "none"),
	]);
	const context = canvas.getContext("webgpu");
	if (!context) return null;
	context.configure({ device, format, alphaMode: "opaque" });

	const uniform = device.createBuffer({
		size: FRAME_SIZE * 16,
		usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
	});
	const storage = device.createBuffer({
		size: STRANDS * POINTS * 16,
		usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
	});
	const indices = tubeIndices();
	const index = device.createBuffer({
		size: indices.byteLength,
		usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
	});
	device.queue.writeBuffer(index, 0, indices);
	const group = device.createBindGroup({
		layout: bindings,
		entries: [
			{ binding: 0, resource: { buffer: uniform } },
			{ binding: 1, resource: { buffer: storage } },
		],
	});
	let targets: GPUTexture[] = [];

	return {
		name: "webgpu",
		resize(width, height) {
			canvas.width = width;
			canvas.height = height;
			for (const target of targets) target.destroy();
			targets = [format, "depth24plus" as const].map((format) =>
				device.createTexture({
					size: [width, height],
					sampleCount: SAMPLES,
					format,
					usage: GPUTextureUsage.RENDER_ATTACHMENT,
				}),
			);
		},
		draw(frame, points) {
			const [colour, depth] = targets;
			if (!colour || !depth) return;
			device.queue.writeBuffer(uniform, 0, frame);
			device.queue.writeBuffer(storage, 0, points);
			const encoder = device.createCommandEncoder();
			const pass = encoder.beginRenderPass({
				colorAttachments: [
					{
						view: colour.createView(),
						resolveTarget: context.getCurrentTexture().createView(),
						loadOp: "clear",
						storeOp: "discard",
					},
				],
				depthStencilAttachment: {
					view: depth.createView(),
					depthClearValue: 1,
					depthLoadOp: "clear",
					depthStoreOp: "discard",
				},
			});
			pass.setBindGroup(0, group);
			pass.setPipeline(strands);
			pass.setIndexBuffer(index, "uint16");
			pass.drawIndexed(indices.length, STRANDS);
			// The ground last: only where no strand is, since it costs the most.
			pass.setPipeline(ground);
			pass.draw(3);
			pass.end();
			device.queue.submit([encoder.finish()]);
		},
		lost: device.lost,
		destroy() {
			device.destroy();
		},
	};
}
