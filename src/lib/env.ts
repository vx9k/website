import { getCloudflareContext } from "@opennextjs/cloudflare";

export type Env = CloudflareEnv;

/** The Worker's bindings, secrets and vars, from inside Next (pages, routes, actions). */
export function getEnv(): Env {
	return getCloudflareContext().env;
}
