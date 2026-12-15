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

test("the footer shows the view count", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByTestId("views")).toHaveText(/◉ \d+ views?/);
});

test("the view counter rejects paths that aren't site paths", async ({ request }) => {
	for (const path of ["work", "//evil.example/", `/${"a".repeat(200)}`]) {
		expect((await request.post("/api/views", { data: { path } })).status()).toBe(400);
	}
	expect((await request.post("/api/views", { data: { path: "/" } })).status()).toBe(204);
});

test("pages set no cookies and store nothing in the browser", async ({ page, context }) => {
	await page.goto("/");
	await expect(page.getByTestId("views")).toHaveText(/views?/);
	expect(await context.cookies()).toEqual([]);
	const stored = await page.evaluate(() => localStorage.length + sessionStorage.length);
	expect(stored).toBe(0);
});

test("admin is forbidden without Cloudflare Access", async ({ request }) => {
	for (const path of ["/admin", "/admin/", "/ADMIN", "/%61dmin"]) {
		expect((await request.get(path)).status(), path).toBe(403);
	}
	expect((await request.post("/admin", { data: "x" })).status()).toBe(403);
	const forged = await request.get("/admin", {
		headers: { "cf-access-jwt-assertion": "e30.e30.x" },
	});
	expect(forged.status()).toBe(403);
});
