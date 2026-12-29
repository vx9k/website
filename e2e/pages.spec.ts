import { expect, test } from "./helpers";

test("home says who vx is and lists the six projects with vx's part", async ({ page }) => {
	const response = await page.goto("/");
	expect(response?.status()).toBe(200);
	await expect(page.locator("h1")).toHaveText("I build stuff");
	const cards = page.locator("#work article");
	await expect(cards.locator("h3")).toHaveText([
		"Hemalith",
		"Arara",
		"Tero",
		"surOS",
		"Hornero",
		"wt-nix",
	]);
	await expect(cards.nth(1)).toContainText(/\d+ of \d+ commits by me/);
	await expect(page.getByText(/contributions in the last year/)).toBeVisible();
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
	await expect(page.getByRole("main").getByRole("link", { name: "Source" })).toHaveAttribute(
		"href",
		"https://github.com/vx9k/hemalith",
	);
});

test("a card leads to its project, whose picture loads", async ({ page }) => {
	await page.goto("/");
	await page.locator("#work article").nth(2).getByRole("link").click();
	await expect(page).toHaveURL(/\/work\/tero$/);
	await expect(page.locator("h1")).toHaveText("Tero");
	const picture = page.locator("main img:visible").first();
	await expect
		.poll(() => picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth))
		.toBeGreaterThan(0);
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
	await expect(page.getByTestId("views")).toHaveText(/^[\d,]+ views?$/);
});

test("the view counter rejects paths that aren't site paths", async ({ request }) => {
	for (const path of ["work", "//evil.example/", `/${"a".repeat(200)}`]) {
		expect((await request.post("/api/views", { data: { path } })).status()).toBe(400);
	}
	expect((await request.post("/api/views", { data: { path: "/" } })).status()).toBe(204);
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
