import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

export { expect };

/**
 * Every page in the tests gets the original pictures: `wrangler dev` encodes each one
 * again for every request, for seconds, and holds up all others meanwhile. One test in
 * meta.spec.ts asks for a transformed picture itself.
 */
export const test = base.extend({
	context: async ({ context }, use) => {
		await context.route("**/cdn-cgi/image/**", (route) => {
			const url = route.request().url();
			return route.continue({ url: url.replace(/cdn-cgi\/image\/[^/]+\//, "") });
		});
		await use(context);
	},
});

export const PATHS = [
	"/",
	"/work/arara",
	"/activity",
	"/guestbook",
	"/contact",
	"/search",
] as const;
export const inSpanish = (path: string) => (path === "/" ? "/es" : `/es${path}`);

/** No WCAG 2.2 AA violations that axe can find. Turnstile's own frame isn't ours. */
export async function expectAccessible(page: Page) {
	const { violations } = await new AxeBuilder({ page })
		.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
		.exclude("iframe")
		.analyze();
	const found = violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`);
	expect(found).toEqual([]);
}

/** Turnstile's test site key always passes; wait for its token before submitting. */
export async function waitForTurnstile(page: Page) {
	await expect(page.locator('input[name="cf-turnstile-response"]')).toHaveValue(/.+/, {
		timeout: 15_000,
	});
}
