/** One triangle that covers the canvas. */
export const VERTEX = `#version 300 es
void main() {
	gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.);
}`;

/**
 * Finds what each pixel shows, once per size: the surface's normal, how far along its
 * strand it is, and which strand. The same shapes as scene 0 of art/render.cpp.
 */
export const SURFACE = `#version 300 es
precision highp float;
uniform vec4 picture; // left, bottom, width and height in pixels
out vec4 surface;
const vec3 EYE = vec3(-.6, -.9, 6.2);

float solid(vec3 p, out float strand, out float along) {
	vec2 c = p.xy - vec2(.78, -.02);
	float u = cos(.6) * c.x + sin(.6) * c.y, a = u * 1.25 + .5, slope = .34 * 1.25 * cos(a);
	float g = .118 + .028 * u, k = 1. / sqrt(1. + slope * slope);
	float y = cos(.6) * c.y - sin(.6) * c.x - .34 * sin(a), d = p.z, n = round(y / g);
	strand = 99.;
	along = u;
	for (float i = n - 1.; i <= n + 1.; i++) {
		if (abs(i) > 7.) continue;
		float r = g * .43, z = r * 1.02 + .012 * sin(u * 2.1 + i * 1.7);
		float e = length(vec2((y - i * g) * k, p.z - z)) - r;
		if (e < d) { d = e; strand = i; }
	}
	float lane = mix(-3., 3., smoothstep(-1.05, .95, u));
	float up = smoothstep(-1.45, -.75, u) * (1. - smoothstep(.65, 1.35, u));
	float e = length(vec2((y - lane * g) * k * .9, p.z - mix(g * .5, g * 1.36, up))) - g * .46;
	if (e < d) { d = e; strand = 20.; }
	return d * .8;
}

void main() {
	vec2 at = (gl_FragCoord.xy - picture.xy) / picture.zw;
	vec3 ray = normalize(vec3((at - .5) * vec2(32. / 9., 2.), 0.) - EYE);
	float strand, along, unused;
	vec3 p = EYE + ray * ((.62 - EYE.z) / ray.z);
	for (int i = 0; i < 64; i++) {
		float d = solid(p, strand, along);
		if (d < .0006) break;
		p += ray * d;
	}
	const vec2 e = vec2(.0012, -.0012);
	vec3 n = normalize(
		e.xyy * solid(p + e.xyy, unused, unused) + e.yyx * solid(p + e.yyx, unused, unused) +
		e.yxy * solid(p + e.yxy, unused, unused) + e.xxx * solid(p + e.xxx, unused, unused));
	surface = vec4(n.xy, along, strand);
}`;

export const PULSES = 16;

/** Only the light that is added to the picture; where there is none, the canvas is clear. */
export const LIGHT = `#version 300 es
precision highp float;
uniform sampler2D surfaces;
uniform vec4 picture;
uniform vec3 lamp; // where it is over the ground, and how strong
uniform vec3 dark, bright, amber; // the steels
uniform float tones[15];
uniform vec4 pulses[${PULSES}]; // strand, head, direction, strength
out vec4 light;
const vec3 EYE = vec3(-.6, -.9, 6.2);

float shine(vec3 n, vec3 h, float rough) {
	float a = rough * rough, c = max(dot(n, h), 0.), d = c * c * (a * a - 1.) + 1.;
	return a * a / (d * d);
}

void main() {
	vec4 s = texelFetch(surfaces, ivec2(gl_FragCoord.xy), 0);
	light = vec4(0.);
	if (s.w > 50.) return;
	bool gold = s.w > 10.;
	vec3 n = vec3(s.xy, sqrt(max(0., 1. - dot(s.xy, s.xy))));
	vec3 metal = gold ? amber : mix(dark, bright, tones[int(s.w) + 7]);
	vec2 at = (gl_FragCoord.xy - picture.xy) / picture.zw;
	vec3 p = vec3((at - .5) * vec2(32. / 9., 2.), .15);

	vec3 to = vec3(lamp.xy, .75) - p, l = normalize(to), h = normalize(l + normalize(EYE - p));
	float near = exp(-dot(to.xy, to.xy) * 3.2);
	float lit = lamp.z * near * (shine(n, h, .42) * .55 + shine(n, h, .75) * .12);

	float glow = 0.;
	for (int i = 0; i < ${PULSES}; i++) {
		vec4 pulse = pulses[i];
		if (pulse.w <= 0. || abs(pulse.x - s.w) > .5) continue;
		float ahead = (s.z - pulse.y) * pulse.z;
		glow += pulse.w * (ahead > 0. ? exp(-ahead * ahead * 500.) : exp(ahead * 5.));
	}

	// Softens the outlines, where the next pixel is on another strand.
	float same = 0.;
	for (int i = 0; i < 8; i++) {
		ivec2 next = ivec2(gl_FragCoord.xy) + ivec2(round(1.3 * vec2(cos(float(i) * .785), sin(float(i) * .785))));
		same += abs(texelFetch(surfaces, next, 0).w - s.w) < .5 ? .125 : 0.;
	}
	// A pulse is brightest along the top of its strand, as if it ran inside the steel, and
	// hotter than the steel itself.
	vec3 inside = gold ? vec3(1., .8, .32) : mix(metal, vec3(.62, .74, .9), .6);
	vec3 c = (metal * lit + inside * glow * (.06 + 1.5 * pow(n.z, 9.))) * smoothstep(.05, .5, n.z);
	c = pow(1. - exp(-c * 1.5), vec3(1. / 1.6)) * smoothstep(.35, 1., same);
	// As much as it adds, it covers: light on bright steel stays short of plain white.
	light = vec4(c, max(c.r, max(c.g, c.b)));
}`;
