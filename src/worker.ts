// The Worker's entry. It wraps the handler OpenNext builds into .open-next/worker.js,
// so site-wide concerns can run around Next.
// biome-ignore lint/suspicious/noTsIgnore: the file exists only after `pnpm build`.
// @ts-ignore
import { default as openNext } from "../.open-next/worker.js";
import { isAdminPath } from "./lib/access";
import { isAdmin } from "./lib/admin-guard";
import { revalidateAfterDeploy } from "./lib/after-deploy";
import { readGithubData } from "./lib/github/store";
import { makeNonce, withNonce, withPlainHeaders } from "./lib/headers";
import { estimateTokens, linkHeader } from "./lib/markdown";
import { markdownPathFor, prefersMarkdown } from "./lib/negotiate";
import { indexPassages } from "./lib/search/meaning";
import { handleMcp } from "./mcp";
import { ask, githubWebhook, live, search } from "./server/api";
import { refreshGithub, revalidatePages } from "./server/refresh";

const text = (body: string, status: number) =>
	withPlainHeaders(
		new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8" } }),
	);

/** Serves a page's Markdown twin from its internal /md route, with the agent headers. */
async function markdownTwin(
	request: Request,
	twin: string,
	env: CloudflareEnv,
	ctx: ExecutionContext,
): Promise<Response> {
	const url = new URL(request.url);
	const inner = new Request(new URL(twin + url.search, url), {
		method: request.method,
		headers: request.headers,
	});
	const response: Response = await openNext.fetch(inner, env, ctx);
	if (!response.ok) return withPlainHeaders(response);
	const body = await response.text();
	return withPlainHeaders(
		new Response(request.method === "HEAD" ? null : body, {
			headers: {
				"content-type": "text/markdown; charset=utf-8",
				vary: "Accept",
				"x-markdown-tokens": String(estimateTokens(body)),
			},
		}),
	);
}

// One check per Worker instance is enough: a new version always starts new instances.
let deployChecked = false;

/**
 * After a deploy: fetches GitHub's figures when none are stored in this version's form,
 * fills in the pages, and indexes the site's text for search if it changed.
 */
async function settle(env: CloudflareEnv, ctx: ExecutionContext): Promise<void> {
	await revalidateAfterDeploy(env.GITHUB, env.CF_VERSION_METADATA?.id, async () => {
		const stored = await readGithubData(env.GITHUB);
		const refreshed = stored === null && (await refreshGithub(env, ctx)) === "updated";
		// Without new figures there are still the stored ones, and the guestbook's notes.
		if (!refreshed) await revalidatePages(env, ctx);
	});
	if (!env.VECTORIZE) return;
	try {
		await indexPassages(env.GITHUB, { ai: env.AI, index: env.VECTORIZE });
	} catch (error) {
		// Out of neurons, perhaps. Search works by words until the next instance tries again.
		console.error("Couldn't index the site's text", error);
	}
}

/** Settles a new version in beside the response, never delaying it. */
function checkDeploy(env: CloudflareEnv, ctx: ExecutionContext): void {
	if (deployChecked) return;
	deployChecked = true;
	ctx.waitUntil(
		settle(env, ctx).catch((error) => {
			deployChecked = false;
			console.error("Couldn't settle in after a deploy", error);
		}),
	);
}

export default {
	async fetch(request, env, ctx) {
		checkDeploy(env, ctx);
		// /admin needs Cloudflare Access. Access stands in front of it on kthread.dev; this
		// also covers any route around Access (a preview URL, a direct request).
		const { pathname } = new URL(request.url);
		if (isAdminPath(pathname) && !(await isAdmin(request.headers, env)))
			return text("Forbidden\n", 403);
		// The read-only MCP server runs beside Next, not inside it.
		if (pathname === "/mcp") return withPlainHeaders(await handleMcp(request, env, ctx));
		// So do these. A socket's response can't be copied to add headers, and needs none.
		if (pathname === "/api/live") return live(request, env);
		if (pathname === "/api/github") return withPlainHeaders(await githubWebhook(request, env));
		if (pathname === "/api/search") return withPlainHeaders(await search(request, env));
		if (pathname === "/api/ask") return withPlainHeaders(await ask(request, env, ctx));
		// The twins' internal route is not an address of its own.
		if (pathname === "/md" || pathname.startsWith("/md/")) return text("Not found\n", 404);

		// A page's Markdown twin: at its path plus .md, or by asking for text/markdown.
		const twin = markdownPathFor(pathname);
		const wantsMarkdown =
			pathname.endsWith(".md") || prefersMarkdown(request.headers.get("accept"));
		if (twin && wantsMarkdown && (request.method === "GET" || request.method === "HEAD")) {
			return markdownTwin(request, twin, env, ctx);
		}

		const response: Response = await openNext.fetch(request, env, ctx);
		// Pages get a fresh nonce on every response, cached or not; everything else the
		// plain headers. Static files get the same plain headers from public/_headers.
		if (!response.headers.get("content-type")?.startsWith("text/html"))
			return withPlainHeaders(response);
		const page = withNonce(response, makeNonce());
		page.headers.append("vary", "Accept");
		page.headers.set("link", linkHeader(pathname));
		return page;
	},

	// Daily at 06:00 UTC (wrangler.jsonc): refresh the GitHub figures, in case a webhook
	// delivery was missed.
	async scheduled(_controller, env, ctx) {
		await refreshGithub(env, ctx);
	},
} satisfies ExportedHandler<CloudflareEnv>;

// OpenNext's revalidation queue runs in this Durable Object; it must be exported here.
// biome-ignore lint/suspicious/noTsIgnore: the file exists only after `pnpm build`.
// @ts-ignore
export { DOQueueHandler } from "../.open-next/worker.js";
export { Live } from "./server/live";
