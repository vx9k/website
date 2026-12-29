import sharp from "sharp";
import { expect, test } from "./helpers";

type Rgb = [number, number, number];

function luminance(rgb: Rgb): number {
	const [r, g, b] = rgb.map((v) => {
		const c = v / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	}) as Rgb;
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: Rgb, b: Rgb): number {
	const [x, y] = [luminance(a), luminance(b)];
	return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// axe can't tell what is behind text that lies on a picture, so this measures it: the
// words are hidden, and their colour is held against every pixel they were on.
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
				const texts = page.locator(
					":is(.hero h1, .hero p, header a:not(:has(svg)), header svg):visible",
				);
				const boxes = await texts.evaluateAll((all) =>
					all.map((el) => {
						const range = document.createRange();
						range.selectNodeContents(el);
						const canvas = document.createElement("canvas").getContext("2d");
						if (canvas) canvas.fillStyle = getComputedStyle(el).color;
						return {
							name: el.textContent ?? "",
							// Large text and icons need 3:1, other text 4.5:1.
							needs: el.matches("h1, svg") ? 3 : 4.5,
							color: String(canvas?.fillStyle ?? ""),
							lines: [...(el.matches("svg") ? el : range).getClientRects()].map(
								({ x, y, width, height }) => ({
									left: Math.round(x),
									top: Math.round(y),
									width: Math.round(width),
									height: Math.round(height),
								}),
							),
						};
					}),
				);
				expect(boxes.length).toBeGreaterThan(4);
				await page.addStyleTag({
					content: ":is(.hero h1, .hero p, header *) { color: transparent !important }",
				});
				const picture = sharp(await page.screenshot());
				for (const { name, needs, color, lines } of boxes) {
					const ink = [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16)) as Rgb;
					for (const line of lines.filter((l) => l.width > 4 && l.height > 4 && l.top >= 0)) {
						const { data, info } = await picture
							.clone()
							.extract(line)
							.removeAlpha()
							.raw()
							.toBuffer({ resolveWithObject: true });
						const all: number[] = [];
						for (let i = 0; i < data.length; i += info.channels)
							all.push(contrast(ink, [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0]));
						// The faintest hundredth is left out: single glints, not something behind a letter.
						const worst = all.sort((a, b) => a - b)[Math.floor(all.length / 100)] ?? 0;
						expect(worst, `${name} (${color})`).toBeGreaterThanOrEqual(needs);
					}
				}
			});
		}
	}
}
