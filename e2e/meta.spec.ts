import { expect, inSpanish, PATHS, test } from "./helpers";

for (const path of [...PATHS, ...PATHS.map(inSpanish)]) {
	test(`${path} points at a share image that exists`, async ({ page, request }) => {
		await page.goto(path);
		const image = await page.locator('meta[property="og:image"]').getAttribute("content");
		expect(image).toMatch(/^https:\/\/kthread\.dev\/og\/(en|es)\/.+\.jpg$/);
		const res = await request.get(new URL(image ?? "").pathname);
		expect(res.status()).toBe(200);
		expect(res.headers()["content-type"]).toBe("image/jpeg");
		// Some apps show no preview for a picture over 300 KB.
		expect((await res.body()).length).toBeLessThan(300_000);
		await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{15,}/);
	});
}

test("a project's page has its own title and address", async ({ page }) => {
	await page.goto("/work/hemalith");
	await expect(page).toHaveTitle("Hemalith · vx");
	await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
		"content",
		"https://kthread.dev/work/hemalith",
	);
});

for (const path of ["/no-such-page", "/es/no-such-page", "/work/nope", "/es/work/nope"]) {
	test(`${path} is a 404 in both languages, with a way home`, async ({ page }) => {
		const res = await page.goto(path);
		expect(res?.status()).toBe(404);
		await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
		const main = page.getByRole("main");
		await expect(main.getByRole("link", { name: "Go home" })).toHaveAttribute("href", "/");
		await expect(main.getByRole("link", { name: "Ir al inicio" })).toHaveAttribute("href", "/es");
	});
}

test("pictures are resized and encoded for the browser that asks", async ({ request }) => {
	const res = await request.get(
		"/cdn-cgi/image/width=640,quality=75,format=auto/art/suros-night.webp",
		{ headers: { accept: "image/avif,image/webp,*/*" } },
	);
	expect(res.status()).toBe(200);
	expect(res.headers()["content-type"]).toBe("image/avif");
});
