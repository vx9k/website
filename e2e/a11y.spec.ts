import { expect, expectAccessible, inSpanish, PATHS, test } from "./helpers";

const VIEWPORTS = [
	{ width: 1440, height: 900 },
	{ width: 1366, height: 768 },
	{ width: 1920, height: 1080 },
	{ width: 768, height: 1024 },
	{ width: 390, height: 844 },
	{ width: 375, height: 667 },
];
const ALL = [...PATHS, ...PATHS.map(inSpanish), "/no-such-page"];

for (const path of ALL) {
	for (const colorScheme of ["dark", "light"] as const) {
		test(`${path} has no axe violations in the ${colorScheme} theme`, async ({ page }) => {
			await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
			await page.goto(path);
			await expectAccessible(page);
			await page.setViewportSize({ width: 390, height: 844 });
			await expectAccessible(page);
		});
	}

	test(`${path} never scrolls sideways and has one h1`, async ({ page }) => {
		await page.goto(path);
		await expect(page.locator("h1")).toHaveCount(1);
		await expect(page.locator("main h1")).toHaveCount(1);
		for (const viewport of VIEWPORTS) {
			await page.setViewportSize(viewport);
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - window.innerWidth,
			);
			expect(overflow, `${viewport.width}px`).toBeLessThanOrEqual(0);
		}
	});

	test(`${path} has headings without gaps`, async ({ page }) => {
		await page.goto(path);
		const levels = await page
			.locator("h1, h2, h3, h4")
			.evaluateAll((all) => all.map((h) => Number(h.tagName[1])));
		expect(levels[0]).toBe(1);
		for (const [i, level] of levels.entries())
			expect(level - (levels[i - 1] ?? 0)).toBeLessThanOrEqual(1);
	});
}

test("the skip link is the first thing Tab reaches, and works", async ({ page }) => {
	await page.goto("/");
	await page.keyboard.press("Tab");
	await expect(page.locator(":focus")).toHaveText("Skip to content");
	await expect(page.locator(":focus")).toBeInViewport();
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/#main$/);
});

test("everything Tab reaches shows a visible focus outline", async ({ page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/activity");
	const seen: string[] = [];
	for (let i = 0; i < 60; i++) {
		await page.keyboard.press("Tab");
		const focus = await page.evaluate(() => {
			const el = document.activeElement;
			if (!el || el === document.body) return null;
			// A radio is invisible; the label's text beside it wears the outline.
			const shown = el.matches(".seg input") ? (el.nextElementSibling ?? el) : el;
			const { outlineStyle, outlineWidth } = getComputedStyle(shown);
			return { name: el.outerHTML.slice(0, 80), outlineStyle, width: parseFloat(outlineWidth) };
		});
		if (!focus) break;
		seen.push(focus.name);
		expect(focus.outlineStyle, focus.name).not.toBe("none");
		expect(focus.width, focus.name).toBeGreaterThanOrEqual(2);
	}
	expect(seen.length).toBeGreaterThan(15);
});

test("the calendar reads each day out with the arrow keys", async ({ page }) => {
	await page.goto("/activity");
	const calendar = page.getByRole("slider", { name: "Contributions" });
	await calendar.focus();
	const last = await calendar.getAttribute("aria-valuenow");
	await page.keyboard.press("ArrowLeft");
	await expect(calendar).toHaveAttribute("aria-valuenow", String(Number(last) - 7));
	await expect(calendar).toHaveAttribute(
		"aria-valuetext",
		/(contributions?|Nothing) on \d+ \w+ \d{4}/,
	);
	await page.keyboard.press("Home");
	await expect(calendar).toHaveAttribute("aria-valuenow", "0");
});
