import { expectReadable } from "./contrast";
import { test } from "./helpers";

for (const colorScheme of ["dark", "light"] as const) {
	for (const [width, height] of [
		[1920, 1080],
		[1440, 900],
		[768, 1024],
		[390, 844],
	] as const) {
		for (const path of ["/", "/es"]) {
			test(`${path} can be read over its picture, ${colorScheme}, ${width}px`, async ({ page }) => {
				await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
				await page.setViewportSize({ width, height });
				await page.goto(path);
				await expectReadable(page);
			});
		}
	}
}
