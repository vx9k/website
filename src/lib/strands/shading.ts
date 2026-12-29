import { CENTRE, FROM, POINTS, STEEL, STEP, TURN, turned } from "./scene";

// How the strands and the ground under them are lit, once for both engines: this is GLSL
// in a small dialect that `toWgsl` can turn into WebGPU's language. Its rules: braces after
// every `if` and `for`, no `?:`, no `out` parameters, nothing assigned to a swizzle, and no
// names that WGSL keeps for itself (`from`, `self`).
//
// The lamp, the studio around it and the metals are those of art/render.cpp. Where that
// follows thousands of rays, this follows a few and widens them by the metal's roughness.

const number = (x: number) => {
	const text = x.toFixed(6);
	return x < 0 ? `(${text})` : text;
};
const vector = (x: number, y: number, z: number) => {
	const { u, v } = turned(x, y);
	return `vec3(${number(u)}, ${number(v)}, ${number(z)})`;
};
const unit = (x: number, y: number, z: number) => {
	const length = Math.hypot(x, y, z);
	return vector(x / length, y / length, z / length);
};

/** What changes from frame to frame: four numbers in each place. */
export const FRAME = {
	/** Where the viewer is, and how many rays each point of a strand reflects. */
	eye: 0,
	view: 1,
	lamp: 2,
	dark: 3,
	bright: 4,
	amber: 5,
	ground: 6,
	sky: 7,
	tones: 8,
} as const;
export const FRAME_SIZE = 12;

/** Points around a strand; the last is the first again. */
export const SIDES = 24;

export const SHADING = `
const vec3 LAMP = ${vector(-3.7 - CENTRE[0], 2.9 - CENTRE[1], 3.5)};
const vec3 LAMP_U = ${vector(0.45, 1.15, 0)};
const vec3 LAMP_V = ${vector(0.62, 0, 0.82)};
const vec3 LAMP_FACING = ${unit(0.943, -0.369, -0.713)};
const vec3 KEY = ${unit(-0.6, 0.5, 0.62)};
const vec3 FILL = ${unit(0.8, -0.45, 0.4)};
const float COS = ${number(Math.cos(TURN))};
const float SIN = ${number(Math.sin(TURN))};

// The strand's middle, radius and glow beside a place, between its two nearest points.
vec4 strandAt(int strand, float u) {
	float k = clamp((u - ${number(FROM)}) / ${number(STEP)}, 0., ${number(POINTS - 1.001)});
	int first = int(floor(k));
	return mix(pointAt(strand, first), pointAt(strand, first + 1), fract(k));
}

vec4 onScreen(vec3 p) {
	vec3 eye = frame[0].xyz;
	vec2 far = eye.xy + (p.xy - eye.xy) * (eye.z / (eye.z - p.z));
	vec2 at = vec2(COS * far.x - SIN * far.y, SIN * far.x + COS * far.y);
	float w = eye.z - p.z;
	return vec4((at * frame[1].xy + frame[1].zw) * w, (.9 - p.z * .6) * w, w);
}

// Where a point of the screen lies on the ground.
vec3 onGround(vec2 screen) {
	vec2 at = (screen - frame[1].zw) / frame[1].xy;
	return vec3(COS * at.x + SIN * at.y, COS * at.y - SIN * at.x, 0.);
}

vec3 alongStrand(int strand, int k) {
	vec4 a = pointAt(strand, max(k - 1, 0));
	vec4 b = pointAt(strand, min(k + 1, ${POINTS - 1}));
	return normalize(vec3(${number(2 * STEP)}, b.x - a.x, b.y - a.y));
}

float within(float x, float soft) {
	return smoothstep(-1. - soft, -1. + soft, x) * (1. - smoothstep(1. - soft, 1. + soft, x));
}

// The light that comes from a direction: the studio, the lamp, and the visitor's own lamp.
vec3 lightFrom(vec3 p, vec3 d, float blur) {
	float day = frame[7].w;
	float key = dot(d, KEY);
	vec3 c = frame[7].xyz * (.55 + .45 * d.z);
	c += vec3(.92, .97, 1.05) * mix(.8, .95, day) * smoothstep(.42 - blur * .5, 1., key);
	c += vec3(.92, .97, 1.05) * .35 * smoothstep(.93 - blur, .985, key);
	c += vec3(.42, .6, .85) * .2 * smoothstep(.35 - blur * .5, .98, dot(d, FILL));

	float facing = dot(d, LAMP_FACING);
	float far = dot(LAMP - p, LAMP_FACING) / min(facing, -.0001);
	if (facing < 0. && far > 0.) {
		vec3 q = p + d * far - LAMP;
		float soft = .04 + blur * far;
		float a = within(dot(q, LAMP_U) / dot(LAMP_U, LAMP_U), soft / length(LAMP_U));
		float b = within(dot(q, LAMP_V) / dot(LAMP_V, LAMP_V), soft / length(LAMP_V));
		c += vec3(4.2) * a * b;
	}

	vec3 near = frame[2].xyz - p;
	float t = dot(near, d);
	if (t > 0. && frame[2].w > 0.) {
		float size = .16 + blur * t * 1.2;
		float miss = length(near - d * t) / size;
		c += vec3(1.02, 1., .95) * frame[2].w * 2.6 * (.16 / size) * exp(-1.6 * miss * miss);
	}
	return c;
}

vec3 steelOf(int strand) {
	vec3 metal = frame[5].xyz;
	if (strand < ${STEEL}) {
		vec4 four = frame[${FRAME.tones} + strand / 4];
		float tone = dot(four, vec4(equal4(strand % 4)));
		metal = mix(frame[3].xyz, frame[4].xyz, tone);
	}
	return metal;
}

vec3 glowOf(int strand) {
	vec3 c = vec3(.36, .64, 1.);
	if (strand == ${STEEL}) {
		c = vec3(1., .62, .16);
	}
	return c;
}

// How much of a widened ray a strand covers. The ray lies in the plane across the strands:
// \`to\` is where the strand is from its start, \`way\` its direction.
float covered(vec2 to, vec2 way, float radius, float soft) {
	float t = dot(to, way);
	float miss = length(to - way * t);
	float wide = .0015 + soft * max(t, 0.);
	float cover = 1. - smoothstep(radius - wide, radius + wide, miss);
	return cover * step(0., t) * min(1., radius / wide);
}

// What a ray that hits another strand sees there: that strand's own reflection.
vec3 reflected(vec3 p, vec3 d, vec3 across, vec3 up, vec2 to, vec2 way, vec4 other, int strand) {
	float t = dot(to, way);
	vec2 miss = to - way * t;
	float into = sqrt(max(other.z * other.z - dot(miss, miss), 0.));
	vec2 flatN = normalize(way * (t - into) - to);
	vec3 n = across * flatN.x + up * flatN.y;
	vec3 onward = reflect(d, n);
	float open = smoothstep(-.35, .55, dot(onward, up));
	// Close by, the strand the ray came from stands in that strand's light.
	open *= 1. - smoothstep(-.3, .6, -dot(onward, d)) * exp(-max(t - into, 0.) * 9.);
	vec3 metal = steelOf(strand);
	return metal * lightFrom(p, onward, .3) * open + glowOf(strand) * other.w * 1.6;
}

vec3 follow(vec3 p, vec3 d, vec3 along, int own, float blur) {
	vec3 across = normalize(vec3(-along.y, along.x, 0.));
	vec3 up = cross(along, across);
	vec2 way = vec2(dot(d, across), dot(d, up));
	float steep = max(length(way), .001);
	way = way / steep;
	float soft = 2. * blur / steep;
	int side = 1;
	if (way.x < 0.) {
		side = -1;
	}
	vec3 c = vec3(0.);
	float clear = 1.;

	// The amber strand crosses over the others, so it comes first.
	if (own != ${STEEL}) {
		vec4 amber = strandAt(${STEEL}, p.x);
		vec3 away = vec3(p.x, amber.x, amber.y) - p;
		vec2 to = vec2(dot(away, across), dot(away, up));
		float cover = covered(to, way, amber.z, soft);
		if (cover > .001) {
			c += cover * reflected(p, d, across, up, to, way, amber, ${STEEL});
			clear *= 1. - cover;
		}
	}
	int next = own + side;
	if (own == ${STEEL}) {
		// Below the amber strand lie the two lanes it is between, whichever way the ray leans.
		float gap = strandAt(8, p.x).x - strandAt(7, p.x).x;
		float lane = (strandAt(${STEEL}, p.x).x - strandAt(7, p.x).x) / gap + 7.;
		next = int(ceil(lane));
		if (side > 0) {
			next = int(floor(lane));
		}
	}
	for (int i = 0; i < 4; i++) {
		int other = next + side * i;
		if (other >= 0 && other < ${STEEL} && clear > .01) {
			vec4 strand = strandAt(other, p.x);
			vec3 away = vec3(p.x, strand.x, strand.y) - p;
			vec2 to = vec2(dot(away, across), dot(away, up));
			float cover = clear * covered(to, way, strand.z, soft);
			if (cover > .001) {
				c += cover * reflected(p, d, across, up, to, way, strand, other);
				clear -= cover;
			}
		}
	}
	// What gets past them goes to the light, or down to the ground between them.
	vec3 beyond = lightFrom(p, d, blur);
	vec3 under = frame[6].xyz * frame[7].xyz * .6;
	return c + clear * mix(under, beyond, smoothstep(-.12 - blur, .1 + blur, d.z));
}

vec3 strandColour(vec3 p, vec3 normal, vec3 tangent, int own) {
	vec3 n = normalize(normal);
	vec3 along = normalize(tangent);
	vec3 view = normalize(p - frame[0].xyz);
	// On an outline the surface may seem to face away; it is then seen exactly from the side.
	n = normalize(n - view * max(dot(n, view) + .015, 0.));
	float rough = .24;
	if (own < ${STEEL}) {
		rough = .2 + .1 * fract(float(own) * .618);
	}
	vec3 metal = steelOf(own);
	float facing = clamp(dot(n, -view), 0., 1.);
	float edge = pow(1. - max(facing, .1), 5.) * (1. - rough * .7);
	vec3 shine = metal + (vec3(1.) - metal) * edge;

	vec3 c = vec3(0.);
	// Seen from the side, rough metal smears what it reflects.
	float spread = rough * rough * 2.1 + .5 * pow(1. - facing, 4.);
	vec3 mirror = reflect(view, n);
	// Around a strand the reflection sweeps fast, along it slowly: so the rays go around.
	vec3 around = normalize(cross(along, n));
	float rays = frame[0].w;
	float all = 0.;
	for (int i = 0; i < int(rays); i++) {
		float at = (float(i) + .5) / rays * 2. - 1.;
		vec3 d = normalize(mirror + around * at * spread * 1.5 + along * spread * .6 * sin(at * 7.));
		if (dot(d, n) < 0.) {
			d = reflect(d, n);
		}
		float weight = 1.35 - .7 * at * at;
		c += follow(p, d, along, own, spread * (.4 + 1.05 / rays)) * weight;
		all += weight;
	}
	c = c / all;

	// A little of what rough metal reflects comes from all around it.
	float stray = .12 * smoothstep(.1, 1., n.z);
	if (own == ${STEEL}) {
		stray = .2 * smoothstep(-.9, .7, n.z);
	}
	c = mix(c, lightFrom(p, normalize(mirror + n), .9), stray);

	float glow = strandAt(own, p.x).w;
	return c * shine + glowOf(own) * glow * (.06 + 1.7 * pow(facing, 10.));
}

vec3 groundColour(vec3 p) {
	vec4 middle = strandAt(7, p.x);
	float gap = strandAt(8, p.x).x - middle.x;
	float slope = (strandAt(7, p.x + .04).x - strandAt(7, p.x - .04).x) / .08;
	vec3 across = normalize(vec3(-slope, 1., 0.));

	vec3 lamp = LAMP - p;
	float far = length(lamp);
	lamp = lamp / far;
	vec2 way = normalize(vec2(dot(lamp, across), lamp.z));
	vec3 near = frame[2].xyz - p;
	float nearFar = length(near);
	near = near / nearFar;
	vec2 nearWay = normalize(vec2(dot(near, across), near.z));

	float lit = 1.;
	float nearLit = 1.;
	float open = 1.;
	vec3 glow = vec3(0.);
	int first = int(clamp(floor((p.y - middle.x) / gap) + 5., 0., ${number(STEEL - 1)}));
	for (int i = 0; i < 8; i++) {
		int strand = first + i;
		if (i == 7 || strand >= ${STEEL}) {
			strand = ${STEEL};
		}
		vec4 s = strandAt(strand, p.x);
		vec2 to = vec2((s.x - p.y) * across.y, s.y);
		lit *= 1. - covered(to, way, s.z, .2);
		nearLit *= 1. - covered(to, nearWay, s.z, .12);
		float away = max(length(to), s.z);
		open *= 1. - .5 * s.z * s.z / (away * away) - .3 * s.z / away;
		glow += glowOf(strand) * s.w * s.z * exp(-away * 11.);
		if (strand == ${STEEL}) {
			break;
		}
	}
	float direct = frame[3].w * lamp.z * max(-dot(lamp, LAMP_FACING), 0.) * 1.576 / (far * far);
	vec3 light = vec3(direct * lit) + frame[7].xyz * 1.05 * open;
	light += vec3(.92, .97, 1.05) * mix(.8, .95, frame[7].w) * .16 * open * mix(.4, 1., lit);
	light += vec3(1.02, 1., .95) * frame[2].w * .22 * near.z * nearLit * exp(-nearFar * nearFar * .55);
	// The ground is matte, but the lamp still lays a broad sheen on it.
	vec3 view = normalize(p - frame[0].xyz);
	vec3 sheen = lightFrom(p, reflect(view, vec3(0., 0., 1.)), .55) * .02 * open * mix(.35, 1., lit);
	return sheen * mix(1., .5, frame[7].w) + frame[6].xyz * light + (vec3(.02) + frame[6].xyz) * glow * 9.;
}

float film(float x) {
	float y = clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.);
	return mix(12.92 * y, 1.055 * pow(max(y, .0031308), .4166667) - .055, step(.0031308, y));
}

// To the screen, with a grain finer than one step of colour so that dark slopes don't band.
vec4 developed(vec3 light, vec2 pixel) {
	vec3 c = light * frame[5].w;
	float grain = fract(52.9829189 * fract(dot(pixel, vec2(.06711056, .00583715)))) - .5;
	return vec4(vec3(film(c.x), film(c.y), film(c.z)) + vec3(grain / 255.), 1.);
}
`;

const TYPES: Record<string, string> = {
	float: "f32",
	int: "i32",
	vec2: "vec2f",
	vec3: "vec3f",
	vec4: "vec4f",
};
const TYPE = Object.keys(TYPES).join("|");
const typed = (type: string, name: string) => `${name}: ${TYPES[type]}`;

/** Turns the dialect above into WGSL. */
export function toWgsl(source: string): string {
	return source
		.replace(
			new RegExp(`^(${TYPE}) (\\w+)\\(([^)]*)\\) \\{`, "gm"),
			(_, type: string, name: string, parameters: string) => {
				const list = parameters
					.split(",")
					.map((p) => p.trim().split(" "))
					.map(([t = "", n = ""]) => typed(t, n));
				return `fn ${name}(${list.join(", ")}) -> ${TYPES[type]} {`;
			},
		)
		.replace(new RegExp(`\\bconst (${TYPE}) (\\w+)`, "g"), (_, t: string, n: string) => {
			return `const ${typed(t, n)}`;
		})
		.replace(new RegExp(`(^\\s*|for \\()(${TYPE}) (\\w+) =`, "gm"), (_, before, t, n) => {
			return `${before}var ${typed(t, n)} =`;
		})
		.replace(/\bfloat\(/g, "f32(")
		.replace(/\bint\(/g, "i32(")
		.replace(/\bvec([234])\(/g, "vec$1f(");
}
