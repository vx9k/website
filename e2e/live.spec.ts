import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { APIRequestContext } from "@playwright/test";
import { expect, test } from "./helpers";

const SECRET = /^GITHUB_WEBHOOK_SECRET=(.+)$/m.exec(readFileSync(".dev.vars", "utf8"))?.[1] ?? "";

function deliver(request: APIRequestContext, event: string, payload: object, secret = SECRET) {
	const data = JSON.stringify(payload);
	return request.post("/api/github", {
		data,
		headers: {
			"content-type": "application/json",
			"x-github-event": event,
			"x-github-delivery": randomUUID(),
			"x-hub-signature-256": `sha256=${createHmac("sha256", secret).update(data).digest("hex")}`,
		},
	});
}

test("the footer says how many people are here", async ({ page, context }) => {
	await page.goto("/contact");
	await expect(page.getByTestId("here")).toHaveText(/\d+ (person|people) here now/);
	const other = await context.newPage();
	await other.goto("/es/contact");
	// Other tests have pages open too, so there are at least two.
	await expect(other.getByTestId("here")).toHaveText(/([2-9]|\d\d+) personas acá ahora/);
});

test("a push shows on the activity page as it reaches GitHub", async ({ page, request }) => {
	await page.goto("/activity");
	await expect(page.getByTestId("here")).toHaveText(/here now/);
	const commits = Number(Date.now() % 9000) + 1000;
	const answer = await deliver(request, "push", {
		ref: "refs/heads/main",
		compare: "https://github.com/vx9k/hemalith/compare/a...b",
		commits: Array.from({ length: commits }, () => ({ author: { username: "vx9k" } })),
		repository: {
			private: false,
			full_name: "vx9k/hemalith",
			html_url: "https://github.com/vx9k/hemalith",
			default_branch: "main",
			owner: { login: "vx9k" },
		},
	});
	expect(answer.status()).toBe(204);
	const text = `${commits.toLocaleString("en")} commits pushed to hemalith`;
	await expect(page.getByRole("link", { name: text })).toBeVisible();
});

test("the webhook refuses a wrong signature", async ({ request }) => {
	expect((await deliver(request, "push", {}, "wrong")).status()).toBe(401);
	expect((await request.get("/api/github")).status()).toBe(405);
});

test("a reaction reaches everyone who is reading", async ({ page, context }) => {
	const heart = (p: typeof page) =>
		p.getByRole("listitem").filter({ hasText: "Bruno" }).getByRole("button", { name: "Heart" });
	const other = await context.newPage();
	await page.goto("/guestbook");
	await other.goto("/guestbook");
	const count = async (p: typeof page) =>
		Number((await heart(p).innerText()).match(/\d+/)?.[0] ?? 0);
	await expect(heart(page)).toBeVisible();
	await expect(heart(other)).toBeVisible();
	const before = await count(page);
	await heart(page).click();
	await expect(heart(page)).toHaveAttribute("aria-pressed", "true");
	await expect.poll(() => count(other)).toBe(before + 1);
	// Once from each page.
	await heart(page).click();
	await other.waitForTimeout(300);
	expect(await count(other)).toBe(before + 1);
});

test("only the site's own pages can open the socket", async ({ request }) => {
	expect((await request.get("/api/live")).status()).toBe(403);
	const stranger = { origin: "https://example.com" };
	expect((await request.get("/api/live", { headers: stranger })).status()).toBe(403);
});
