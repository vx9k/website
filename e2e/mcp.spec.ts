import type { APIRequestContext } from "@playwright/test";
import { expect, test } from "./helpers";

const HEADERS = {
	"content-type": "application/json",
	accept: "application/json, text/event-stream",
};

const SLUGS = ["hemalith", "arara", "tero", "suros", "hornero", "wt-nix"];

/** One JSON-RPC call to /mcp; reads a JSON or an SSE answer. */
async function rpc(request: APIRequestContext, method: string, params: unknown = {}, id = 1) {
	const res = await request.post("/mcp", {
		headers: HEADERS,
		data: { jsonrpc: "2.0", id, method, params },
	});
	expect(res.status(), method).toBe(200);
	const text = await res.text();
	const data = text.trimStart().startsWith("{")
		? text
		: (text.split("\n").find((l) => l.startsWith("data: ")) ?? "").slice("data: ".length);
	return JSON.parse(data);
}

const init = (request: APIRequestContext) =>
	rpc(request, "initialize", {
		protocolVersion: "2025-06-18",
		capabilities: {},
		clientInfo: { name: "e2e", version: "1.0.0" },
	});

test("the MCP server lists exactly the six read-only tools", async ({ request }) => {
	const hello = await init(request);
	expect(hello.result.serverInfo.name).toBe("kthread-dev");
	const list = await rpc(request, "tools/list", {}, 2);
	const names = list.result.tools.map((t: { name: string }) => t.name).sort();
	expect(names).toEqual([
		"get_activity",
		"get_project",
		"list_contributions",
		"list_projects",
		"read_guestbook",
		"search_site",
	]);
	for (const tool of list.result.tools) expect(tool.annotations?.readOnlyHint).toBe(true);
});

test("list_projects returns the six projects", async ({ request }) => {
	await init(request);
	const call = await rpc(request, "tools/call", { name: "list_projects", arguments: {} }, 3);
	const projects = JSON.parse(call.result.content[0].text);
	expect(projects.map((p: { slug: string }) => p.slug)).toEqual(SLUGS);
});

test("search_site finds by words, with whole links", async ({ request }) => {
	await init(request);
	const params = { name: "search_site", arguments: { query: "compositor", lang: "es" } };
	const call = await rpc(request, "tools/call", params, 5);
	const [first] = JSON.parse(call.result.content[0].text);
	expect(first.title).toBe("Tero");
	expect(first.url).toMatch(/^https:\/\/kthread\.dev\/es\/work\/tero/);
});

test("get_project reports an unknown slug as an error", async ({ request }) => {
	await init(request);
	const call = await rpc(
		request,
		"tools/call",
		{ name: "get_project", arguments: { slug: "nope" } },
		4,
	);
	expect(call.result.isError).toBe(true);
});

test("the JSON API answers, open to any origin", async ({ request }) => {
	const list = await request.get("/api/projects");
	expect(list.status()).toBe(200);
	expect(list.headers()["access-control-allow-origin"]).toBe("*");
	expect((await list.json()).map((p: { slug: string }) => p.slug)).toEqual(SLUGS);
	const one = await request.get("/api/projects/wt-nix");
	expect((await one.json()).title).toBe("wt-nix");
	const missing = await request.get("/api/projects/nope");
	expect(missing.status()).toBe(404);
	expect(await missing.json()).toEqual({ error: "not_found" });
	const guestbook = await request.get("/api/guestbook");
	const body = await guestbook.json();
	expect(Array.isArray(body.notes)).toBe(true);
	expect(JSON.stringify(body)).not.toMatch(/reason|original/);
});

test("the well-known files are served with their types", async ({ request }) => {
	const catalog = await request.get("/.well-known/api-catalog");
	expect(catalog.status()).toBe(200);
	expect(catalog.headers()["content-type"]).toContain("application/linkset+json");
	expect((await catalog.json()).linkset[0]["service-desc"][0].href).toBe(
		"https://kthread.dev/openapi.json",
	);
	for (const path of [
		"/openapi.json",
		"/.well-known/mcp/server-card.json",
		"/.well-known/agent-skills/index.json",
	]) {
		const res = await request.get(path);
		expect(res.status(), path).toBe(200);
		expect(res.headers()["content-type"], path).toContain("application/json");
		expect(res.headers()["access-control-allow-origin"], path).toBe("*");
	}
	const skill = await request.get("/.well-known/agent-skills/read-kthread-dev/SKILL.md");
	expect(skill.status()).toBe(200);
	expect(await skill.text()).toContain("name: read-kthread-dev");
});

test("nothing lets an agent write", async ({ request }) => {
	for (const path of ["/api/projects", "/api/guestbook", "/api/activity"]) {
		expect((await request.post(path, { data: {} })).status(), path).toBe(405);
	}
});
