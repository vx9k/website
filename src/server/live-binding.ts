/**
 * The one Live object, or undefined where the binding is missing. Apart from live.ts so
 * that Next's code can use it without the Durable Object's own.
 */
export const liveOf = (env: CloudflareEnv) => env.LIVE?.getByName("site");
