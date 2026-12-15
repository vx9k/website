import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const HELD = "Thanks. Your note is waiting for a quick look and will appear soon.";

// Turnstile's test site key always passes; wait for its token before submitting.
async function waitForTurnstile(page: import("@playwright/test").Page) {
	await expect(page.locator('input[name="cf-turnstile-response"]')).toHaveValue(/.+/, {
		timeout: 15_000,
	});
}

test("a valid note is published or held for a look", async ({ page }) => {
	const body = `Testing the guestbook ${Date.now()}`;
	await page.goto("/guestbook");
	await page.getByLabel("Name", { exact: true }).fill("Playwright");
	await page.getByLabel("Note", { exact: true }).fill(body);
	await expect(page.getByText(`${[...body].length} / 280`)).toBeVisible();
	await waitForTurnstile(page);
	await page.getByRole("button", { name: "Sign" }).click();
	// Locally Workers AI isn't available, so the note is held; in production it publishes.
	await expect(
		page.getByText(HELD).or(page.getByRole("listitem").filter({ hasText: body })),
	).toBeVisible();
});

test("a note over 280 characters shows the length error", async ({ page }) => {
	await page.goto("/guestbook");
	await page.getByLabel("Name", { exact: true }).fill("Playwright");
	await page.getByLabel("Note", { exact: true }).fill("a".repeat(281));
	await expect(page.getByText("281 / 280")).toBeVisible();
	await waitForTurnstile(page);
	await page.getByRole("button", { name: "Sign" }).click();
	await expect(page.locator("#sign-result")).toHaveText("Write a note of up to 280 characters.");
});

test("an http website is refused", async ({ page }) => {
	await page.goto("/guestbook");
	await page.getByLabel("Name", { exact: true }).fill("Playwright");
	await page.getByLabel(/Website/).fill("http://example.com");
	await page.getByLabel("Note", { exact: true }).fill("hello");
	await page.getByRole("button", { name: "Sign" }).click();
	// The browser's own check stops it first; the server would refuse it too.
	expect(
		await page.getByLabel(/Website/).evaluate((el: HTMLInputElement) => el.validity.valid),
	).toBe(false);
});

test("the guestbook has no axe violations", async ({ page }) => {
	await page.goto("/guestbook");
	await waitForTurnstile(page);
	const results = await new AxeBuilder({ page })
		.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
		.exclude("iframe")
		.analyze();
	expect(results.violations).toEqual([]);
});
