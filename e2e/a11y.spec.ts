import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const VIEWPORTS = [
	{ width: 1440, height: 900 },
	{ width: 390, height: 844 },
];

for (const viewport of VIEWPORTS) {
	test(`home has no axe violations at ${viewport.width}×${viewport.height}`, async ({ page }) => {
		await page.setViewportSize(viewport);
		await page.goto("/");
		const results = await new AxeBuilder({ page })
			.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
			.analyze();
		expect(results.violations).toEqual([]);
	});

	test(`home doesn't scroll sideways at ${viewport.width}px`, async ({ page }) => {
		await page.setViewportSize(viewport);
		await page.goto("/");
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth,
		);
		expect(overflow).toBeLessThanOrEqual(0);
	});
}

test("the skip link is the first thing Tab reaches", async ({ page }) => {
	await page.goto("/");
	await page.keyboard.press("Tab");
	await expect(page.locator(":focus")).toHaveText("Skip to content");
});

test("every link shows a visible focus outline", async ({ page }) => {
	await page.goto("/");
	const links = page.locator("a");
	const count = await links.count();
	expect(count).toBeGreaterThan(0);
	for (let i = 0; i < count; i++) {
		await page.keyboard.press("Tab");
		const outline = await page.evaluate(() => {
			const el = document.activeElement as HTMLElement | null;
			if (!el) return null;
			const style = getComputedStyle(el);
			return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
		});
		expect(outline?.style).not.toBe("none");
		expect(outline?.width ?? 0).toBeGreaterThanOrEqual(2);
	}
});
