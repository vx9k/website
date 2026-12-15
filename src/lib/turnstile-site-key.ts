// Public by design. Inlined at build time: production builds use the real widget's key;
// CI and local end-to-end builds set Turnstile's always-passing test key instead.
export const TURNSTILE_SITE_KEY =
	process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "0x4AAAAAAGwvewslgaovQQq9";

/** The id of the Turnstile script tag, so the widget can wait for it to load. */
export const TURNSTILE_SCRIPT_ID = "turnstile-api";
