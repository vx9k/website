import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

export type Env = CloudflareEnv;

export function getEnv(): Env {
	return getCloudflareContext().env;
}

/**
 * The bindings when rendering at runtime, or null during `next build`, where reaching
 * them would need a Cloudflare login. Pages prerendered without them fill in with the
 * first visit after the deploy (see after-deploy.ts).
 */
export async function runtimeEnv(): Promise<Env | null> {
	if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return null;
	return (await getCloudflareContext({ async: true })).env;
}
