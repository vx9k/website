// The Worker's entry. It wraps the handler OpenNext builds into .open-next/worker.js,
// so site-wide concerns can run around Next.
// biome-ignore lint/suspicious/noTsIgnore: the file exists only after `pnpm build`.
// @ts-ignore
import { default as openNext } from "../.open-next/worker.js";
import { isAdminPath } from "./lib/access";
import { isAdmin } from "./lib/admin-guard";
import { revalidateAfterDeploy } from "./lib/after-deploy";
import { runCron } from "./lib/cron";
import { makeNonce, withNonce, withPlainHeaders } from "./lib/headers";
import { estimateTokens, linkHeader } from "./lib/markdown";
import { markdownPathFor, prefersMarkdown } from "./lib/negotiate";
import { handleMcp } from "./mcp";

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

/**
 * Re-renders the pages that show data, through Next's own route. It is called in-process,
 * so no request leaves the Worker.
 */
async function revalidatePages(env: CloudflareEnv, ctx: ExecutionContext): Promise<void> {
	const request = new Request(new URL("/api/revalidate", env.SITE_URL), {
		method: "POST",
		headers: { authorization: `Bearer ${env.REVALIDATE_SECRET}` },
	});
	const response: Response = await openNext.fetch(request, env, ctx);
	if (!response.ok) throw new Error(`Revalidation answered ${response.status}`);
}

// One check per Worker instance is enough: a new version always starts new instances.
let deployChecked = false;

/** Fills in the pages after a deploy, beside the response and never delaying it. */
function checkDeploy(env: CloudflareEnv, ctx: ExecutionContext): void {
	if (deployChecked) return;
	deployChecked = true;
	ctx.waitUntil(
		revalidateAfterDeploy(env.GITHUB, env.CF_VERSION_METADATA?.id, () =>
			revalidatePages(env, ctx),
		).catch((error) => {
			deployChecked = false;
			console.error("Couldn't revalidate the pages after a deploy", error);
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

	// Daily at 06:00 UTC (wrangler.jsonc): refresh the GitHub figures.
	async scheduled(_controller, env, ctx) {
		await runCron(env, () => revalidatePages(env, ctx));
	},
} satisfies ExportedHandler<CloudflareEnv>;

// OpenNext's revalidation queue runs in this Durable Object; it must be exported here.
// biome-ignore lint/suspicious/noTsIgnore: the file exists only after `pnpm build`.
// @ts-ignore
export { DOQueueHandler } from "../.open-next/worker.js";
