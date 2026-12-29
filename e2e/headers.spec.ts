import type { Page } from "@playwright/test";
import { expect, test } from "./helpers";

const nonceOf = (csp: string | null) => /'nonce-([^']+)'/.exec(csp ?? "")?.[1];

function collectCspErrors(page: Page): string[] {
	const errors: string[] = [];
	page.on("console", (msg) => {
		if (/Content Security Policy|Content-Security-Policy|CSP/i.test(msg.text()))
			errors.push(msg.text());
	});
	page.on("pageerror", (err) => errors.push(String(err)));
	return errors;
}

for (const path of [
	"/",
	"/es",
	"/activity",
	"/guestbook",
	"/work/hemalith",
	"/search",
	"/no-such-page",
]) {
	test(`${path} loads with no CSP violations and every script has the nonce`, async ({ page }) => {
		const errors = collectCspErrors(page);
		const response = await page.goto(path);
		const csp = response?.headers()["content-security-policy"] ?? null;
		const nonce = nonceOf(csp);
		expect(nonce).toBeTruthy();
		await page.waitForLoadState("load");
		// The live socket is allowed too.
		await expect(page.getByTestId("here")).toHaveText(/\d/);
		if (path === "/guestbook") {
			// Turnstile's token only appears if its scripts were allowed to run.
			await expect(page.locator('input[name="cf-turnstile-response"]')).toHaveValue(/.+/, {
				timeout: 15_000,
			});
		}
		// Every script the server sent carries this response's nonce.
		const html = await response?.text();
		const tags = html?.match(/<script\b[^>]*>/gi) ?? [];
		expect(tags.length).toBeGreaterThan(0);
		for (const tag of tags) expect(tag).toContain(`nonce="${nonce}"`);
		expect(errors).toEqual([]);
	});
}

test("the 404 page is a 404", async ({ request }) => {
	expect((await request.get("/no-such-page")).status()).toBe(404);
});

test("each response gets its own nonce", async ({ request }) => {
	const a = nonceOf((await request.get("/")).headers()["content-security-policy"] ?? null);
	const b = nonceOf((await request.get("/")).headers()["content-security-policy"] ?? null);
	expect(a).toBeTruthy();
	expect(a).not.toBe(b);
});

test("pages, APIs and static files carry the security headers", async ({ request, page }) => {
	await page.goto("/");
	const asset = await page.locator('script[src^="/_next/static/"]').first().getAttribute("src");
	for (const path of [
		"/",
		"/api/views",
		asset ?? "",
		"/art/hemalith-night.webp",
		"/api/search?q=vulkan",
		"/index.md",
	]) {
		const headers = (await request.get(path)).headers();
		expect(headers["strict-transport-security"], path).toBe("max-age=63072000; includeSubDomains");
		expect(headers["x-content-type-options"], path).toBe("nosniff");
		expect(headers["x-frame-options"], path).toBe("DENY");
		expect(headers["content-security-policy"], path).toBeTruthy();
	}
	expect((await request.get("/_headers")).status()).toBe(404);
});
