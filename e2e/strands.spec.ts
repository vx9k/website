import type { Page } from "@playwright/test";
import sharp from "sharp";
import { expectReadable } from "./contrast";
import { expect, test } from "./helpers";

// The tests' browser draws WebGL in software, which visitors' browsers are asked not to.
test.use({ launchOptions: { args: ["--enable-unsafe-swiftshader"] } });

async function open(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const get = HTMLCanvasElement.prototype.getContext;
		HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string) {
			return get.call(this, kind, { antialias: false, depth: false });
		} as typeof get;
	});
	await page.goto("/");
	// A canvas is 300 pixels wide until something draws on it.
	await expect
		.poll(() => page.locator("canvas").evaluate((c) => (c as HTMLCanvasElement).width))
		.not.toBe(300);
}

const STRANDS = { x: 620, y: 250, width: 240, height: 200 };
const WORDS = { x: 0, y: 100, width: 380, height: 400 };

/** Waits until nothing moves, and returns the part of the page asked for. */
async function still(page: Page, clip: typeof STRANDS): Promise<Buffer> {
	let last: Buffer = Buffer.alloc(0);
	await expect
		.poll(
			async () => {
				const next = await page.screenshot({ clip });
				const same = next.equals(last);
				last = next;
				return same;
			},
			{ timeout: 20_000, intervals: [400] },
		)
		.toBe(true);
	return last;
}
const brightness = async (image: Buffer) =>
	(await sharp(image).stats()).channels.reduce((sum, c) => sum + c.mean, 0);

test("the strands light up under the pointer and rest without it", async ({ page }) => {
	await page.setViewportSize({ width: 900, height: 600 });
	await page.emulateMedia({ colorScheme: "dark" });
	await open(page);
	const dark = await brightness(await still(page, STRANDS));
	const words = await still(page, WORDS);

	await page.mouse.move(740, 350);
	const lit = await brightness(await still(page, STRANDS));
	expect(lit).toBeGreaterThan(dark + 10);
	expect(await still(page, WORDS)).toEqual(words);

	await page.mouse.move(740, 590);
	await page.mouse.wheel(0, 700);
	await page.mouse.move(400, 300);
	await page.mouse.wheel(0, -700);
	await page.evaluate(() => document.documentElement.dispatchEvent(new Event("pointerleave")));
	expect(await brightness(await still(page, STRANDS))).toBeLessThan(lit - 5);
});

for (const colorScheme of ["dark", "light"] as const)
	test(`the bar can be read with the light behind it, ${colorScheme}`, async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 720 });
		await page.emulateMedia({ colorScheme });
		await open(page);
		await page.mouse.move(1000, 60);
		await still(page, { x: 640, y: 0, width: 640, height: 200 });
		await expectReadable(page);
	});

test("with reduced motion there is only the picture", async ({ page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	await expect(page.locator("h1")).toBeVisible();
	await expect(page.locator("canvas")).toHaveCount(0);
});
