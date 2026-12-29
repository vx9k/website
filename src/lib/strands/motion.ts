import type { Lamp, Pulse } from "./renderer";
import { type Place, type Point, strandAt } from "./scene";
import { PULSES } from "./shaders";

// The strands can be seen from about -2.6 to 2.6 along their length.
const END = 2.8;
const SPEED = 2.6;
const PULSE_LIFE = 1.5;
/** Long enough to run past the whole picture. */
const SIGNAL_LIFE = 2.4;
/** One pass of the lamp when the page opens. It ends by itself in under five seconds. */
const OPENING = 2.6;
const STILL = 0.002;

type Running = Place & { direction: 1 | -1; power: number; age: number; life: number };

/** Where the lamp and the pulses are. Knows nothing about drawing, or about the page. */
export class Motion {
	private lamp: Lamp = { x: -2, y: -1, power: 0 };
	private goal: Lamp = { x: -2, y: -1, power: 0 };
	private running: Running[] = [];
	private under: number | null = null;
	private opening: number | null = 0;

	/** The pointer is here. Coming onto another strand sends a pulse both ways from it. */
	point(at: Point): void {
		// A lamp that was out lights up where the pointer is, instead of flying there.
		if (this.lamp.power < 0.05) this.lamp = { ...at, power: this.lamp.power };
		this.opening = null;
		this.goal = { ...at, power: 1 };
		const place = strandAt(at);
		if (place && place.strand !== this.under) this.pulse(place, 0.8);
		this.under = place?.strand ?? null;
	}

	/** The pointer has left: the lamp goes out where it is. */
	leave(): void {
		if (this.opening === null) this.goal.power = 0;
		this.under = null;
	}

	/** Sends light both ways along a strand. When too many are running, this one is left out. */
	private pulse(place: Place, power: number): void {
		if (this.running.length + 2 > PULSES) return;
		for (const direction of [1, -1] as const)
			this.running.push({ ...place, direction, power, age: 0, life: PULSE_LIFE });
	}

	/** Sends light down a whole strand, from its lower left end. */
	signal(strand: number, power: number): void {
		if (this.running.length + 1 > PULSES) return;
		this.running.push({ strand, along: -END, direction: 1, power, age: 0, life: SIGNAL_LIFE });
	}

	/** Moves everything on by `seconds`. False when nothing moves any more. */
	step(seconds: number): boolean {
		const dt = Math.min(seconds, 0.05);
		if (this.opening !== null) {
			this.opening += dt / OPENING;
			const t = Math.min(1, this.opening);
			this.goal = { x: -1.3 + 3.4 * t, y: -1.1 + 1.9 * t, power: Math.sin(t * Math.PI) };
			if (this.opening >= 1) this.opening = null;
		}
		const follow = 1 - Math.exp(-dt * 11);
		this.lamp.x += (this.goal.x - this.lamp.x) * follow;
		this.lamp.y += (this.goal.y - this.lamp.y) * follow;
		this.lamp.power += (this.goal.power - this.lamp.power) * (1 - Math.exp(-dt * 5));
		for (const p of this.running) {
			p.age += dt;
			p.along += p.direction * SPEED * dt;
		}
		this.running = this.running.filter((p) => p.age < p.life && p.along * p.direction < END + 1);
		const settled =
			Math.abs(this.goal.power - this.lamp.power) < STILL &&
			(this.lamp.power < STILL ||
				Math.hypot(this.goal.x - this.lamp.x, this.goal.y - this.lamp.y) < STILL);
		if (settled) this.lamp = { ...this.goal };
		return this.opening !== null || this.running.length > 0 || !settled;
	}

	now(): { lamp: Lamp; pulses: Pulse[] } {
		return {
			lamp: this.lamp,
			pulses: this.running.map((p) => ({
				strand: p.strand,
				along: p.along,
				direction: p.direction,
				power: p.power * Math.min(1, p.age * 10, 1.6 * (1 - p.age / p.life)),
			})),
		};
	}
}
