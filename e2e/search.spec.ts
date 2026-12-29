import type { Page } from "@playwright/test";
import { expect, expectAccessible, test } from "./helpers";

const field = (page: Page) => page.getByRole("searchbox", { name: "Search or ask" });

test("Ctrl+K opens search, typing finds, and following a result closes it", async ({ page }) => {
	await page.goto("/contact");
	await page.getByRole("link", { name: "Search" }).waitFor();
	await page.keyboard.press("Control+k");
	const dialog = page.getByRole("dialog", { name: "Search" });
	await expect(dialog).toBeVisible();
	await expect(field(page)).toBeFocused();
	await page.keyboard.type("compositor");
	await expect(dialog.getByRole("listitem").first()).toContainText("Tero");
	await expectAccessible(page);
	await dialog.getByRole("link").first().click();
	await expect(page).toHaveURL(/\/work\/tero/);
	await expect(dialog).toBeHidden();
});

test("the button opens the same dialog, and Escape closes it", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("link", { name: "Search" }).click();
	await expect(page.getByRole("dialog")).toBeVisible();
	await expect(field(page)).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).toBeHidden();
	await expect(page).toHaveURL(/\/$/);
});

test("/search?q= searches at once, and says when there is nothing", async ({ page }) => {
	await page.goto("/search?q=microkernel");
	await expect(page.getByRole("main").getByRole("listitem").first()).toContainText("surOS");
	await field(page).fill("xyzzyq");
	await expect(page.getByRole("main").getByRole("status")).toHaveText("Nothing found.");
});

test("finds the Spanish text under /es", async ({ page }) => {
	await page.goto("/es/search?q=compositor");
	const first = page.getByRole("main").getByRole("link").first();
	await expect(first).toContainText("Tero");
	await expect(first).toHaveAttribute("href", /^\/es\/work\/tero/);
});

test("shows an answer as it arrives, with the sources it used", async ({ page }) => {
	const sources = [
		{ title: "Hemalith", heading: null, url: "/work/hemalith", excerpt: "" },
		{ title: "Arara", heading: "Rendering", url: "/work/arara", excerpt: "" },
	];
	const events = [
		{ sources },
		{ choices: [{ delta: { content: "Arara has its own Vulkan " } }] },
		{ choices: [{ delta: { content: "renderer [2]." } }] },
	];
	let asked: unknown;
	await page.route("**/api/ask", async (route) => {
		asked = route.request().postDataJSON();
		await route.fulfill({
			contentType: "text/event-stream",
			body: `${events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("")}data: [DONE]\n\n`,
		});
	});
	await page.goto("/search");
	await field(page).fill("What uses Vulkan?");
	await page.getByRole("button", { name: "Ask" }).click();
	const answer = page.getByRole("region", { name: "Answer" });
	await expect(answer).toContainText("Arara has its own Vulkan renderer [2].", { timeout: 15_000 });
	await expect(answer.getByRole("link")).toHaveText(["Arara, Rendering"]);
	expect(asked).toMatchObject({ question: "What uses Vulkan?", lang: "en" });
	expect((asked as { token: string }).token).not.toBe("");
	await expectAccessible(page);
});

test("says so when the model can't answer", async ({ page }) => {
	// Locally there is no Workers AI, as when the day's allowance is spent.
	await page.goto("/search");
	await field(page).fill("What uses Vulkan?");
	await page.getByRole("button", { name: "Ask" }).click();
	await expect(page.getByRole("main").getByRole("alert")).toHaveText(
		"The model didn't answer. Search still works.",
		{ timeout: 15_000 },
	);
});

test("the APIs refuse what they can't use", async ({ request }) => {
	expect((await request.get("/api/search")).status()).toBe(400);
	expect((await request.get(`/api/search?q=${"a".repeat(301)}`)).status()).toBe(400);
	expect((await request.get("/api/search?q=x&lang=fr")).status()).toBe(400);
	expect((await request.get("/api/ask")).status()).toBe(405);
	const empty = await request.post("/api/ask", { data: { question: " " } });
	expect(await empty.json()).toEqual({ error: "question" });
	const robot = await request.post("/api/ask", { data: { question: "Vulkan?" } });
	expect(robot.status()).toBe(403);
	expect(await robot.json()).toEqual({ error: "human" });
});
