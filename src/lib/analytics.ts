// Cloudflare Web Analytics, the site's only analytics: no cookies, no fingerprinting.
// Public by design and inlined at build time. CI builds set it empty, which leaves the
// beacon out, so test runs don't count as visits.
export const ANALYTICS_TOKEN =
	process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN ?? "87555d639440432fa517e7dd21ecea63";
