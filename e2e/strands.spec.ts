import type { Page } from "@playwright/test";
import sharp from "sharp";
import { expectReadable } from "./contrast";
import { expect, test } from "./helpers";

// The tests' browser has no graphics card and draws WebGL in software, slowly. The page
// refuses that, so `open` hides it.
test.use({ launchOptions: { args: ["--enable-unsafe-swiftshader"] } });

const PAUSE = { name: "Pause the motion" };
const START = { name: "Start the motion" };

declare global {
	interface Window {
		/** How many frames are still to be drawn, how many have passed, and what follows the next one. */
		drawing: { left: number; frames: number; after?: () => void };
	}
}

/**
 * Opens the home page. The strands move, and the page finds that it keeps up, but only the
 * first `draw` frames are drawn, so that software doesn't slow them down.
 */
async function open(page: Page, [width, height]: [number, number], draw: number) {
	await page.addInitScript((left) => {
		window.drawing = { left, frames: 0 };
		const { drawArrays, drawElementsInstanced, getParameter } = WebGL2RenderingContext.prototype;
		WebGL2RenderingContext.prototype.getParameter = function (name) {
			const value = getParameter.call(this, name);
			return typeof value === "string" ? value.replace(/swiftshader/gi, "card") : value;
		};
		WebGL2RenderingContext.prototype.drawElementsInstanced = function (...args) {
			if (window.drawing.left > 0) drawElementsInstanced.apply(this, args);
		};
		// The ground, which is the last thing in every frame.
		WebGL2RenderingContext.prototype.drawArrays = function (...args) {
			window.drawing.frames++;
			if (window.drawing.left <= 0) return;
			drawArrays.apply(this, args);
			window.drawing.left--;
			window.drawing.after?.();
		};
	}, draw);
	await page.setViewportSize({ width, height });
	await page.goto("/");
	await expect(page.locator("canvas[data-drawn]")).toHaveCSS("opacity", "1");
}
const frames = (page: Page) => page.evaluate(() => window.drawing.frames);
const pass = async (page: Page, count: number) => {
	const from = await frames(page);
	await expect.poll(() => frames(page), { timeout: 15_000 }).toBeGreaterThanOrEqual(from + count);
};
/** Draws one more frame, and pauses on it. */
async function pause(page: Page) {
	const button = await page.getByRole("button", PAUSE).elementHandle();
	await page.evaluate(
		(button) =>
			new Promise<void>((resolve) => {
				window.drawing.left = 1;
				window.drawing.after = () => {
					window.drawing.after = undefined;
					(button as HTMLElement).click();
					resolve();
				};
			}),
		button,
	);
	await expect(page.getByRole("button", START)).toBeVisible();
}

const strands = (page: Page) =>
	page.screenshot({ clip: { x: 400, y: 200, width: 160, height: 160 } });
const brightness = async (image: Buffer) =>
	(await sharp(image).stats()).channels.reduce((sum, c) => sum + c.mean, 0);

test("the strands move until they are paused, and again when asked", async ({ page }) => {
	await open(page, [640, 480], 0);
	await pass(page, 70);
	await pause(page);
	const first = await strands(page);
	const count = await frames(page);
	await page.waitForTimeout(500);
	expect(await frames(page)).toBe(count);
	expect((await strands(page)).equals(first)).toBe(true);

	await page.getByRole("button", START).click();
	await pass(page, 20);
	await pause(page);
	expect((await strands(page)).equals(first)).toBe(false);
});

test("with reduced motion they lie still until asked, and follow the theme", async ({ page }) => {
	await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
	await open(page, [640, 480], 2);
	await expect(page.getByRole("button", START)).toBeVisible();
	const night = await strands(page);
	const count = await frames(page);
	await page.waitForTimeout(500);
	expect(await frames(page)).toBe(count);
	await page.evaluate(() => {
		window.drawing.left = 1;
	});

	await page.getByRole("button", { name: "Switch to light" }).click();
	await expect
		.poll(async () => brightness(await strands(page)))
		.toBeGreaterThan((await brightness(night)) + 100);

	await page.getByRole("button", START).click();
	await pass(page, 3);
});

for (const colorScheme of ["dark", "light"] as const)
	for (const [width, height] of [
		[1280, 720],
		[390, 844],
	] as const)
		for (const [where, x, y] of [
			["bar", 0.8, 50],
			["words", 0.3, 420],
		] as const)
			test(`readable with the light on the ${where}, ${colorScheme}, ${width}px`, async ({
				page,
			}) => {
				await page.emulateMedia({ colorScheme });
				await open(page, [width, height], 0);
				await page.mouse.move(width * x, y);
				// Long enough for the lamp to come over and for lights to run.
				await pass(page, 120);
				await pause(page);
				await expectReadable(page);
			});

for (const [what, none] of [
	["without graphics", true],
	["where only software would draw it,", false],
] as const)
	test(`${what} the picture stays`, async ({ page }) => {
		await page.addInitScript((none) => {
			if (none) HTMLCanvasElement.prototype.getContext = () => null;
		}, none);
		await page.goto("/");
		await expect(page.locator("h1")).toBeVisible();
		await page.waitForLoadState("networkidle");
		await expect(page.locator(".scene canvas")).toHaveCSS("opacity", "0");
		await expect(page.getByRole("button", PAUSE)).toHaveCount(0);
	});
