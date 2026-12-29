import { expect, inSpanish, PATHS, test } from "./helpers";

for (const path of PATHS) {
	test(`${path} exists in both languages and each names the other`, async ({ page }) => {
		for (const [address, lang] of [
			[path, "en"],
			[inSpanish(path), "es"],
		] as const) {
			await page.goto(address);
			await expect(page.locator("html")).toHaveAttribute("lang", lang);
			const link = (rel: string) => page.locator(`link[rel="${rel}"]`);
			await expect(link("canonical")).toHaveAttribute(
				"href",
				new RegExp(`^https://kthread\\.dev${address === "/" ? "/?" : address}$`),
			);
			await expect(page.locator('link[hreflang="es"]')).toHaveAttribute(
				"href",
				`https://kthread.dev${inSpanish(path)}`,
			);
			await expect(page.locator('link[hreflang="x-default"]')).toHaveCount(1);
		}
	});
}

test("the language link leads to the same page in the other language", async ({ page }) => {
	await page.goto("/work/suros");
	await page.getByRole("banner").getByRole("link", { name: "Español" }).click();
	await expect(page).toHaveURL(/\/es\/work\/suros$/);
	await expect(page.locator("html")).toHaveAttribute("lang", "es");
	await page.getByRole("banner").getByRole("link", { name: "English" }).click();
	await expect(page).toHaveURL(/\/work\/suros$/);
});

test("the menu on a phone has every section and the other language", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/es/activity");
	await page.getByRole("button", { name: "Menú" }).click();
	const menu = page.getByRole("navigation", { name: "Menú" });
	await expect(menu.getByRole("link")).toHaveText([
		"Proyectos",
		"Actividad",
		"Visitas",
		"Contacto",
		"English",
	]);
	await menu.getByRole("link", { name: "Contacto" }).click();
	await expect(page).toHaveURL(/\/es\/contact$/);
	await expect(menu).toBeHidden();
});
