import { expect, test } from "@playwright/test";

test("home lists Hemalith before wt-nix and no other projects", async ({ page }) => {
	await page.goto("/");
	const titles = page.locator("#work article h2");
	await expect(titles).toHaveText(["Hemalith", "wt-nix"]);
});

test("home links the other public repos to GitHub", async ({ page }) => {
	await page.goto("/");
	for (const repo of ["nix", "dots", "nvim"]) {
		await expect(page.getByRole("link", { name: repo, exact: true })).toHaveAttribute(
			"href",
			`https://github.com/vx9k/${repo}`,
		);
	}
});

test("a project page has its title and a Source link", async ({ page }) => {
	await page.goto("/work/hemalith");
	await expect(page.locator("h1")).toHaveText("Hemalith");
	await expect(page.getByRole("link", { name: /Source/ })).toHaveAttribute(
		"href",
		"https://github.com/vx9k/hemalith",
	);
});

test("an unknown project is a 404", async ({ request }) => {
	const response = await request.get("/work/nope");
	expect(response.status()).toBe(404);
});

// Local and CI runs have no GitHub figures in KV: pages must still render, just without them.
test("renders without figures when KV is empty", async ({ page }) => {
	const response = await page.goto("/");
	expect(response?.status()).toBe(200);
	await expect(page.locator("#work")).not.toContainText("★");
	await expect(page.locator("#work")).not.toContainText("updated");
	const project = await page.goto("/work/wt-nix");
	expect(project?.status()).toBe(200);
	await expect(page.getByRole("heading", { name: "Activity" })).toHaveCount(0);
});

test("revalidation needs the secret", async ({ request }) => {
	expect((await request.post("/api/revalidate")).status()).toBe(401);
	expect(
		(
			await request.post("/api/revalidate", { headers: { authorization: "Bearer wrong" } })
		).status(),
	).toBe(401);
});
