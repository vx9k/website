import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Width and height from a PNG's IHDR chunk. */
function pngSize(bytes: Buffer) {
	expect(bytes.subarray(1, 4).toString("ascii")).toBe("PNG");
	return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

for (const path of ["/og/home.png", "/og/work/hemalith.png", "/og/work/wt-nix.png"]) {
	test(`${path} is a 1200×630 PNG`, async ({ request }) => {
		const res = await request.get(path);
		expect(res.status()).toBe(200);
		expect(res.headers()["content-type"]).toBe("image/png");
		expect(pngSize(await res.body())).toEqual({ width: 1200, height: 630 });
	});
}

test("pages point at their share image", async ({ page }) => {
	await page.goto("/work/hemalith");
	await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
		"content",
		"https://kthread.dev/og/work/hemalith.png",
	);
	await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
		"href",
		"https://kthread.dev/work/hemalith",
	);
	await expect(page).toHaveTitle("Hemalith · vx");
});

test("an unknown path is a 404 with the nav and a way home", async ({ page }) => {
	const res = await page.goto("/no-such-page");
	expect(res?.status()).toBe(404);
	await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
	await expect(page.locator("h1")).toHaveCount(1);
	await expect(page.getByRole("main").getByRole("link", { name: /home/i })).toHaveAttribute(
		"href",
		"/",
	);
	const results = await new AxeBuilder({ page })
		.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
		.analyze();
	expect(results.violations).toEqual([]);
});
