// biome-ignore lint/suspicious/noTsIgnore: the file exists only after `pnpm build`.
// @ts-ignore
import { default as openNext } from "../../.open-next/worker.js";
import { runCron } from "../lib/cron";

/** What OpenNext needs of a context; a Durable Object's state has it as well. */
type Context = Pick<ExecutionContext, "waitUntil">;

/**
 * Re-renders the pages that show data, through Next's own route. It is called in-process,
 * so no request leaves the Worker.
 */
export async function revalidatePages(env: CloudflareEnv, ctx: Context): Promise<void> {
	const request = new Request(new URL("/api/revalidate", env.SITE_URL), {
		method: "POST",
		headers: { authorization: `Bearer ${env.REVALIDATE_SECRET}` },
	});
	const response: Response = await openNext.fetch(request, env, ctx);
	if (!response.ok) throw new Error(`Revalidation answered ${response.status}`);
}

/** Fetches GitHub's figures again and re-renders the pages that show them. */
export const refreshGithub = (env: CloudflareEnv, ctx: Context) =>
	runCron(env, () => revalidatePages(env, ctx));
