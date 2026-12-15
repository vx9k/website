// The Worker's entry. It wraps the handler OpenNext builds into .open-next/worker.js,
// so site-wide concerns can run around Next.
// biome-ignore lint/suspicious/noTsIgnore: the file exists only after `pnpm build`.
// @ts-ignore
import { default as openNext } from "../.open-next/worker.js";
import { runCron } from "./lib/cron";

export default {
	fetch(request, env, ctx) {
		return openNext.fetch(request, env, ctx);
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
