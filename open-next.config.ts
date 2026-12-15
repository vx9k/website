import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

export default {
	// Pages render once and are served from the cache until a tag is revalidated.
	// KV holds the cache (R2 needs a payment method to enable); D1 holds the tags;
	// a Durable Object queue runs revalidations. All within the free plans.
	...defineCloudflareConfig({
		incrementalCache: kvIncrementalCache,
		tagCache: d1NextTagCache,
		queue: doQueue,
		enableCacheInterception: true,
	}),
	// OpenNext runs `pnpm build` by default, and `build` is OpenNext itself: without
	// this it calls itself until the machine runs out of memory.
	buildCommand: "pnpm next build",
};
