import type { Page } from "@playwright/test";
import { expect, test } from "./helpers";

const ground = (page: Page) =>
	page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
const DARK = "rgb(15, 19, 23)";
const LIGHT = "rgb(233, 238, 242)";

test("follows the system, also when it changes", async ({ page }) => {
	await page.emulateMedia({ colorScheme: "light" });
	await page.goto("/contact");
	expect(await ground(page)).toBe(LIGHT);
	await page.emulateMedia({ colorScheme: "dark" });
	expect(await ground(page)).toBe(DARK);
});

test("a choice wins over the system and lasts, until System takes it back", async ({ page }) => {
	await page.emulateMedia({ colorScheme: "dark" });
	await page.goto("/contact");
	await page.getByRole("button", { name: "Switch to light" }).click();
	expect(await ground(page)).toBe(LIGHT);
	await expect(page.getByRole("radio", { name: "Light" })).toBeChecked();

	await page.reload();
	// Set before the first paint, not once React has loaded.
	await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
	expect(await ground(page)).toBe(LIGHT);

	await page.getByRole("radio", { name: "System" }).check();
	expect(await ground(page)).toBe(DARK);
	expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test("only the pictures for the theme on screen are fetched", async ({ page }) => {
	const pictures: string[] = [];
	page.on("request", (request) => {
		if (request.url().includes("/art/")) pictures.push(request.url());
	});
	await page.emulateMedia({ colorScheme: "light" });
	await page.goto("/work/tero");
	await expect(page.locator("main img.by-day").first()).toBeVisible();
	await page.waitForLoadState("networkidle");
	expect(pictures.length).toBeGreaterThan(0);
	expect(pictures.filter((url) => url.includes("-night"))).toEqual([]);
});

test("pages set no cookies, and store nothing until a theme is chosen", async ({
	page,
	context,
}) => {
	await page.goto("/");
	await expect(page.getByTestId("views")).toHaveText(/views?/);
	const stored = () => page.evaluate(() => ({ ...localStorage, ...sessionStorage }));
	expect(await stored()).toEqual({});
	await page.getByRole("button", { name: /Switch to/ }).click();
	expect(Object.keys(await stored())).toEqual(["theme"]);
	expect(await context.cookies()).toEqual([]);
});
