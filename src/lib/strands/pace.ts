/** Frames that take longer than this on average are too slow; far longer, hopeless. */
const SLOW_MS = 24;
const HOPELESS_MS = 70;
/** The first frames after a change say nothing about the ones that follow. */
const IGNORED = 10;
const JUDGED = 45;
/**
 * A longer wait than this isn't a slow frame: the tab was hidden, or the page was busy. Unless
 * it happens this often in a row: then the strands are what keeps the page busy.
 */
const PAUSE_MS = 250;
const MOST_PAUSES = 3;

/** How many rays each point of a strand reflects, and how few still look like metal. */
export const RAYS = 7;
const FEWEST_RAYS = 3;

/**
 * Decides how much work goes into a frame. When frames come too slowly it follows fewer
 * rays, and then draws fewer of the screen's pixels, down to one for each point of the page.
 * If that doesn't help, the work wasn't the reason (a phone saving its battery shows 30
 * frames a second at most), and it goes back to what it did before.
 */
export class Pace {
	rays = RAYS;
	/** The part of the screen's pixels that is drawn, along each side. */
	scale = 1;
	private frames = 0;
	private total = 0;
	/** How it went with everything on, and before the latest change. */
	private first = { scale: 1, ms: Number.POSITIVE_INFINITY };
	private last = this.first;
	private settled = false;
	private pauses = 0;

	/** One more frame, on a screen with `density` pixels to a point. */
	judge(ms: number, density: number): "same" | "changed" | "hopeless" {
		if (this.settled) return "same";
		if (ms > PAUSE_MS) return ++this.pauses < MOST_PAUSES ? "same" : "hopeless";
		this.pauses = 0;
		this.frames++;
		if (this.frames > IGNORED) this.total += ms;
		if (this.frames < IGNORED + JUDGED) return "same";

		const average = this.total / JUDGED;
		this.frames = 0;
		this.total = 0;
		if (average < SLOW_MS) {
			this.settled = true;
			return "same";
		}
		const { first, last } = this;
		const least = this.rays <= FEWEST_RAYS && density * this.scale < 1.05;
		const useless = this.scale < last.scale && average > last.ms * 0.9;
		if (least || useless) {
			this.settled = true;
			if (average > HOPELESS_MS) return "hopeless";
			if (average <= first.ms * 0.9) return "same";
			this.rays = RAYS;
			this.scale = first.scale;
			return "changed";
		}
		if (this.rays === RAYS) this.first = { scale: this.scale, ms: average };
		this.last = { scale: this.scale, ms: average };
		if (this.rays > FEWEST_RAYS) this.rays = FEWEST_RAYS;
		else this.scale *= Math.max(0.75, 1 / (density * this.scale));
		return "changed";
	}
}
