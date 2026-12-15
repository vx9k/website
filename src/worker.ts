// The Worker's entry. It wraps the handler OpenNext builds into .open-next/worker.js,
// so site-wide concerns can run around Next.
// biome-ignore lint/suspicious/noTsIgnore: the file exists only after `pnpm build`.
// @ts-ignore
import { default as openNext } from "../.open-next/worker.js";
import { isAdminPath } from "./lib/access";
import { isAdmin } from "./lib/admin-guard";
import { runCron } from "./lib/cron";
import { makeNonce, withNonce, withPlainHeaders } from "./lib/headers";

export default {
	async fetch(request, env, ctx) {
		// /admin needs Cloudflare Access. Access stands in front of it on kthread.dev; this
		// also covers any route around Access (a preview URL, a direct request).
		if (isAdminPath(new URL(request.url).pathname) && !(await isAdmin(request.headers, env))) {
			return withPlainHeaders(
				new Response("Forbidden", { status: 403, headers: { "content-type": "text/plain" } }),
			);
		}
		const response: Response = await openNext.fetch(request, env, ctx);
		// Pages get a fresh nonce on every response, cached or not; everything else the
		// plain headers. Static files get the same plain headers from public/_headers.
		const isPage = response.headers.get("content-type")?.startsWith("text/html");
		return isPage ? withNonce(response, makeNonce()) : withPlainHeaders(response);
	},

	// Daily at 06:00 UTC (wrangler.jsonc): refresh the GitHub figures. Revalidation goes
	// through Next's own route, called in-process, so no request leaves the Worker.
	async scheduled(_controller, env, ctx) {
		await runCron(env, async () => {
			const request = new Request(new URL("/api/revalidate", env.SITE_URL), {
				method: "POST",
				headers: { authorization: `Bearer ${env.REVALIDATE_SECRET}` },
			});
			const response: Response = await openNext.fetch(request, env, ctx);
			if (!response.ok) throw new Error(`Revalidation answered ${response.status}`);
		});
	},
} satisfies ExportedHandler<CloudflareEnv>;

// OpenNext's revalidation queue runs in this Durable Object; it must be exported here.
// biome-ignore lint/suspicious/noTsIgnore: the file exists only after `pnpm build`.
// @ts-ignore
export { DOQueueHandler } from "../.open-next/worker.js";
