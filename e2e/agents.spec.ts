import { expect, test } from "./helpers";

const BROWSER_ACCEPT =
	"text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8";

test("the home page answers Markdown to an agent that asks for it", async ({ request }) => {
	const res = await request.get("/", { headers: { accept: "text/markdown" } });
	expect(res.status()).toBe(200);
	expect(res.headers()["content-type"]).toBe("text/markdown; charset=utf-8");
	expect(res.headers().vary).toContain("Accept");
	expect(Number(res.headers()["x-markdown-tokens"])).toBeGreaterThan(0);
	const body = await res.text();
	expect(body.startsWith("# vx\n")).toBe(true);
	expect(body.indexOf("Hemalith")).toBeLessThan(body.indexOf("wt-nix"));
});

test("a project's .md path is its Markdown twin", async ({ request }) => {
	const res = await request.get("/work/hemalith.md");
	expect(res.status()).toBe(200);
	expect(res.headers()["content-type"]).toBe("text/markdown; charset=utf-8");
	expect(await res.text()).toContain("# Hemalith");
});

test("every page has a twin, in both languages", async ({ request }) => {
	for (const path of ["/guestbook.md", "/index.md", "/activity.md", "/contact.md", "/search.md"]) {
		for (const address of [path, `/es${path}`]) {
			const res = await request.get(address);
			expect(res.status(), address).toBe(200);
			expect(res.headers()["content-type"], address).toBe("text/markdown; charset=utf-8");
		}
	}
});

test("a browser gets HTML with the discovery Link header", async ({ request }) => {
	const res = await request.get("/", { headers: { accept: BROWSER_ACCEPT } });
	expect(res.headers()["content-type"]).toContain("text/html");
	expect(res.headers().vary).toContain("Accept");
	expect(res.headers().link).toContain('</index.md>; rel="alternate"; type="text/markdown"');
	expect(res.headers().link).toContain('</llms.txt>; rel="describedby"');
});

test("unknown twins are 404s and the internal route isn't reachable", async ({ request }) => {
	expect((await request.get("/work/nope.md")).status()).toBe(404);
	expect((await request.get("/md")).status()).toBe(404);
	expect((await request.get("/md/en/work/hemalith")).status()).toBe(404);
	expect((await request.get("/admin.md")).status()).toBe(403);
});

test("the discovery files answer with the right types", async ({ request }) => {
	const llms = await request.get("/llms.txt");
	expect(llms.status()).toBe(200);
	expect(llms.headers()["content-type"]).toContain("text/plain");
	expect(await llms.text()).toContain("# vx");

	const full = await request.get("/llms-full.txt");
	expect(full.status()).toBe(200);
	expect(await full.text()).toContain("# Guestbook");

	const robots = await request.get("/robots.txt");
	expect(robots.status()).toBe(200);
	expect(robots.headers()["content-type"]).toContain("text/plain");
	const robotsText = await robots.text();
	expect(robotsText).toContain("Content-Signal: search=yes, ai-input=yes, ai-train=no");
	expect(robotsText).toContain("Disallow: /admin");

	const sitemap = await request.get("/sitemap.xml");
	expect(sitemap.status()).toBe(200);
	expect(sitemap.headers()["content-type"]).toContain("xml");
	const xml = await sitemap.text();
	for (const path of [
		"/",
		"/work/hemalith",
		"/activity",
		"/es",
		"/es/work/wt-nix",
		"/es/contact",
	]) {
		expect(xml).toContain(`<loc>https://kthread.dev${path}</loc>`);
	}
});

test("pages carry JSON-LD", async ({ page }) => {
	await page.goto("/");
	const home = await page.locator('script[type="application/ld+json"]').textContent();
	expect(JSON.parse(home ?? "{}")["@graph"][0]["@type"]).toBe("Person");
	await page.goto("/work/hemalith");
	const project = await page.locator('script[type="application/ld+json"]').textContent();
	expect(JSON.parse(project ?? "{}")["@type"]).toBe("SoftwareSourceCode");
});
