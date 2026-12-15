// The Worker's entry. It wraps the handler OpenNext builds into .open-next/worker.js,
// so site-wide concerns can run around Next.
// biome-ignore lint/suspicious/noTsIgnore: the file exists only after `pnpm build`.
// @ts-ignore
import { default as openNext } from "../.open-next/worker.js";

export default {
	fetch(request, env, ctx) {
		return openNext.fetch(request, env, ctx);
	},
} satisfies ExportedHandler<CloudflareEnv>;

// OpenNext's revalidation queue runs in this Durable Object; it must be exported here.
// biome-ignore lint/suspicious/noTsIgnore: the file exists only after `pnpm build`.
// @ts-ignore
export { DOQueueHandler } from "../.open-next/worker.js";
