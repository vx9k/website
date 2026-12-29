import { FIELDS, FROM, gapAt, type Place, POINTS, rest, STEEL, STEP, STRANDS, TO } from "./scene";

// Fixed steps, so the cables behave the same at 30 and at 240 frames a second.
const STEP_SECONDS = 1 / 240;
const MOST_STEPS = 12;
/** How fast a wave runs along a strand, squared, over the points' distance squared. */
const TENSION = 3.1 ** 2 / STEP ** 2;
/** Pulls a strand back to its place, and calms it down. */
const HOLD = 46;
const DRAG = 2.4;
/** Calms sharp kinks first, as the stiffness of a cable does. */
const STIFFNESS = 0.009 / STEP ** 2;
/** How hard two strands push each other apart when they touch. */
const CONTACT = 9000;
/** How far the pointer reaches; its pull fades out smoothly up to there, or it would leave kinks. */
const REACH = 0.36;

/** The still picture's strands take this long to come to life. */
const WAKE_SECONDS = 3;
const LIGHTS = 24;
const LIGHT_SPEED = 2.1;

type Light = {
	strand: number;
	/** Where its head is. */
	u: number;
	direction: 1 | -1;
	power: number;
	age: number;
	life: number;
};

/** The strands as cables: they swell and sway, ring when plucked, and push each other. */
export class Cables {
	/** v, z, radius and glow of every point of every strand, for the graphics. */
	readonly points = new Float32Array(STRANDS * POINTS * FIELDS);
	private readonly offset = new Float32Array(STRANDS * POINTS * 2);
	private readonly speed = new Float32Array(STRANDS * POINTS * 2);
	private lights: Light[] = [];
	private seconds = 0;
	private left = 0;
	private nextLight = 1.2;
	private pointer: (Place & { across: number; along: number }) | null = null;
	private under = -1;
	/** Nothing is pushed out of place, so there is nothing to work out. */
	private calm = true;

	constructor(private readonly random: () => number = Math.random) {
		this.settle(0);
	}

	/** The pointer is at a place, having come there within `seconds`. Null: it left. */
	point(place: Place | null, seconds = 1 / 60): void {
		if (!place) {
			this.pointer = null;
			this.under = -1;
			return;
		}
		const was = this.pointer ?? { ...place, across: 0, along: 0 };
		const time = Math.max(seconds, 1 / 240);
		const limit = (speed: number) => Math.max(-6, Math.min(6, speed));
		this.pointer = {
			...place,
			across: limit((place.v - was.v) / time),
			along: limit((place.u - was.u) / time),
		};
		const strand = this.at(place);
		if (strand >= 0 && strand !== this.under && this.under !== -1) {
			const power = Math.min(0.7, 0.22 + Math.abs(this.pointer.across) * 0.1);
			this.light(strand, place.u, 1, power);
			this.light(strand, place.u, -1, power);
		}
		this.under = strand;
	}

	/** The topmost strand at a place, or -1. */
	at({ u, v }: Place): number {
		const k = Math.round((u - FROM) / STEP);
		if (k < 0 || k >= POINTS) return -1;
		let found = -1;
		let top = Number.NEGATIVE_INFINITY;
		for (let s = 0; s < STRANDS; s++) {
			const i = (s * POINTS + k) * FIELDS;
			const [across = 0, z = 0, radius = 0] = this.points.subarray(i, i + 3);
			if (Math.abs(v - across) > gapAt(u) * 0.5 || z + radius < top) continue;
			found = s;
			top = z + radius;
		}
		return found;
	}

	private still(): boolean {
		const small = (x: number) => Math.abs(x) < 1e-4;
		if (!this.offset.every(small) || !this.speed.every((x) => Math.abs(x) < 1e-3)) return false;
		this.offset.fill(0);
		this.speed.fill(0);
		return true;
	}

	/** A click or a tap pushes the strands there apart, and they spring back. */
	pluck({ u, v }: Place): void {
		const strand = this.at({ u, v });
		if (strand < 0) return;
		this.calm = false;
		this.light(strand, u, 1, 0.9);
		this.light(strand, u, -1, 0.9);
		for (let a = 0; a < STRANDS * POINTS; a++) {
			const across = (this.points[a * FIELDS] as number) - v;
			const along = FROM + (a % POINTS) * STEP - u;
			const far = (across * across + along * along) / (REACH * REACH);
			if (far >= 1) continue;
			const near = (1 - far) ** 3;
			this.speed[a * 2] = (this.speed[a * 2] as number) + near * Math.sign(across || 1) * 0.9;
			this.speed[a * 2 + 1] = (this.speed[a * 2 + 1] as number) + near * 1.5;
		}
	}

	/** Light down a whole strand, with a tug at its end that runs along with it. */
	signal(strand: number, power: number): void {
		this.light(strand, FROM, 1, power, 3);
		this.calm = false;
		for (let k = 4; k < 26; k++) {
			const i = (strand * POINTS + k) * 2;
			const bump = Math.sin(((k - 4) / 22) * Math.PI) * power;
			this.speed[i] = (this.speed[i] ?? 0) + bump * 0.7;
			this.speed[i + 1] = (this.speed[i + 1] ?? 0) + bump * 1.1;
		}
	}

	/** Moves everything on. */
	step(seconds: number): void {
		this.left += seconds;
		let steps = Math.floor(this.left / STEP_SECONDS);
		this.left -= steps * STEP_SECONDS;
		// After a long pause it carries on from where it was, instead of catching up.
		steps = Math.min(steps, MOST_STEPS);
		const time = steps * STEP_SECONDS;
		this.seconds += time;
		if (this.pointer) this.calm = false;
		for (let i = 0; i < steps && !this.calm; i++) this.integrate();
		if (!this.pointer && !this.calm) this.calm = this.still();
		if (this.pointer) {
			// Without news the pointer has stopped, and stops dragging.
			const fade = Math.exp(-time * 14);
			this.pointer.across *= fade;
			this.pointer.along *= fade;
		}
		this.traffic(time);
		this.settle(Math.min(1, this.seconds / WAKE_SECONDS));
	}

	private light(strand: number, u: number, direction: 1 | -1, power: number, life = 1.7): void {
		if (this.lights.length < LIGHTS)
			this.lights.push({ strand, u, direction, power, age: 0, life });
	}

	/** Now and then a light runs down some strand by itself, like work given to a thread. */
	private traffic(time: number): void {
		for (const light of this.lights) {
			light.age += time;
			light.u += light.direction * LIGHT_SPEED * time;
		}
		this.lights = this.lights.filter((l) => l.age < l.life && l.u > FROM - 1 && l.u < TO + 1);
		this.nextLight -= time;
		if (this.nextLight > 0) return;
		this.nextLight = 0.5 + 1.3 * this.random();
		this.light(Math.floor(this.random() * STRANDS), FROM, 1, 0.35 + 0.4 * this.random(), 3);
	}

	/** One step of the wave equation on every strand, with the pointer and the contacts. */
	private integrate(): void {
		const { offset, speed, points, pointer } = this;
		const dt = STEP_SECONDS;
		for (let s = 0; s < STRANDS; s++) {
			for (let k = 1; k < POINTS - 1; k++) {
				const i = (s * POINTS + k) * 2;
				for (let axis = 0; axis < 2; axis++) {
					const a = i + axis;
					const here = offset[a] as number;
					const now = speed[a] as number;
					const bend = (offset[a - 2] as number) - 2 * here + (offset[a + 2] as number);
					const shear = (speed[a - 2] as number) - 2 * now + (speed[a + 2] as number);
					speed[a] = now + dt * (TENSION * bend + STIFFNESS * shear - HOLD * here - DRAG * now);
				}
			}
			if (pointer) this.drag(s, pointer);
		}
		// Neighbours that touch push each other apart; a pushed one pushes the next.
		for (let s = 0; s < STEEL - 1; s++) {
			for (let k = 1; k < POINTS - 1; k++) {
				const p = (s * POINTS + k) * FIELDS;
				const q = p + POINTS * FIELDS;
				const across = (points[q] as number) - (points[p] as number);
				const up = (points[q + 1] as number) - (points[p + 1] as number);
				const apart = Math.hypot(across, up) || 1;
				const deep = ((points[p + 2] as number) + (points[q + 2] as number)) * 0.98 - apart;
				if (deep <= 0) continue;
				const push = (dt * CONTACT * deep) / apart;
				const i = (s * POINTS + k) * 2;
				const j = i + POINTS * 2;
				speed[i] = (speed[i] as number) - push * across;
				speed[i + 1] = (speed[i + 1] as number) - push * up;
				speed[j] = (speed[j] as number) + push * across;
				speed[j + 1] = (speed[j + 1] as number) + push * up;
			}
		}
		for (let a = 0; a < offset.length; a++)
			offset[a] = Math.max(-0.5, Math.min(0.5, (offset[a] as number) + dt * (speed[a] as number)));
		this.place();
	}

	/** The pointer drags the strands it passes over, and lifts them towards the viewer. */
	private drag(strand: number, pointer: NonNullable<Cables["pointer"]>): void {
		const middle = Math.round((pointer.u - FROM) / STEP);
		const reach = Math.ceil(REACH / STEP);
		for (let k = Math.max(1, middle - reach); k < Math.min(POINTS - 1, middle + reach); k++) {
			const at = strand * POINTS + k;
			const across = (this.points[at * FIELDS] as number) - pointer.v;
			const along = FROM + k * STEP - pointer.u;
			const far = (across * across + along * along) / (REACH * REACH);
			if (far >= 1) continue;
			const near = (1 - far) ** 3;
			const i = at * 2;
			const speed = this.speed[i] as number;
			this.speed[i] = speed + near * STEP_SECONDS * 26 * (pointer.across * 0.35 - speed);
			this.speed[i + 1] = (this.speed[i + 1] as number) + near * STEP_SECONDS * 7;
		}
	}

	/** Puts the offsets on top of where the strands rest. */
	private place(): void {
		for (let i = 0, p = 0; i < this.offset.length; i += 2, p += FIELDS) {
			this.points[p] = (this.resting[p] as number) + (this.offset[i] as number);
			const z = (this.resting[p + 1] as number) + (this.offset[i + 1] as number);
			// The ground stops them.
			this.points[p + 1] = Math.max(z, (this.points[p + 2] as number) * 0.9);
		}
	}

	private readonly resting = new Float32Array(STRANDS * POINTS * FIELDS);

	/** Works out where the strands rest now, and how brightly each point glows. */
	private settle(life: number): void {
		const awake = life * life * (3 - 2 * life);
		for (let s = 0; s < STRANDS; s++)
			for (let k = 0; k < POINTS; k++) {
				const p = (s * POINTS + k) * FIELDS;
				rest(s, FROM + k * STEP, this.seconds, awake, this.resting, p);
				this.points[p + 2] = this.resting[p + 2] as number;
				this.points[p + 3] = 0;
			}
		this.place();
		for (const light of this.lights) {
			const power = light.power * Math.min(1, light.age * 8, 1.8 * (1 - light.age / light.life));
			for (let k = 0; k < POINTS; k++) {
				const ahead = (FROM + k * STEP - light.u) * light.direction;
				if (ahead > 0.25 || ahead < -1.6) continue;
				const p = (light.strand * POINTS + k) * FIELDS + 3;
				const glow = ahead > 0 ? Math.exp(-ahead * ahead * 130) : Math.exp(ahead * 3.4);
				this.points[p] = (this.points[p] as number) + power * glow;
			}
		}
	}
}
