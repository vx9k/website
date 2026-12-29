import { SITE_URL } from "./site";

const TURNSTILE = "https://challenges.cloudflare.com";
const ANALYTICS = "https://cloudflareinsights.com";
const LIVE = SITE_URL.replace("https:", "wss:");

const POWERFUL_FEATURES = [
	"accelerometer",
	"autoplay",
	"camera",
	"display-capture",
	"geolocation",
	"gyroscope",
	"hid",
	"magnetometer",
	"microphone",
	"midi",
	"payment",
	"publickey-credentials-get",
	"screen-wake-lock",
	"serial",
	"usb",
	"xr-spatial-tracking",
];

function pageCsp(nonce: string): string {
	return [
		"default-src 'self'",
		// Only scripts carrying this response's nonce run, plus what they load.
		`script-src 'nonce-${nonce}' 'strict-dynamic'`,
		// React and next/image set style attributes; styles can't run code.
		"style-src 'self' 'unsafe-inline'",
		"img-src 'self' data:",
		"font-src 'self'",
		// The live socket, spelled out for browsers whose 'self' doesn't cover wss.
		`connect-src 'self' ${LIVE} ${ANALYTICS}`,
		`frame-src ${TURNSTILE}`,
		"base-uri 'none'",
		"form-action 'self'",
		"frame-ancestors 'none'",
		"object-src 'none'",
		"upgrade-insecure-requests",
	].join("; ");
}

// For anything that isn't a page (JSON, Markdown, files): nothing in it may run.
const PLAIN_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'";

/** The headers on every response; with a nonce, the CSP for an HTML page. */
export function securityHeaders(nonce?: string): Record<string, string> {
	return {
		"Content-Security-Policy": nonce ? pageCsp(nonce) : PLAIN_CSP,
		// Two years, subdomains, not preloaded (preloading is hard to undo).
		"Strict-Transport-Security": "max-age=63072000; includeSubDomains",
		"X-Content-Type-Options": "nosniff",
		"X-Frame-Options": "DENY",
		"Referrer-Policy": "strict-origin-when-cross-origin",
		"Permissions-Policy": POWERFUL_FEATURES.map((f) => `${f}=()`).join(", "),
		"Cross-Origin-Opener-Policy": "same-origin",
	};
}

/** 16 random bytes, base64: a fresh nonce for each response. */
export function makeNonce(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(16));
	return btoa(String.fromCharCode(...bytes));
}

function withHeaders(response: Response, headers: Record<string, string>): Response {
	// Responses from the cache or a fetch can be immutable; copy before changing.
	const out = new Response(response.body, response);
	for (const [name, value] of Object.entries(headers)) out.headers.set(name, value);
	return out;
}

/**
 * Adds the nonce to every script (and script preload) in a page and sets the headers
 * with the matching CSP. Runs in the Worker, after the page cache, so cached pages
 * still get a fresh nonce on every response.
 */
export function withNonce(response: Response, nonce: string): Response {
	const setNonce = { element: (el: Element) => void el.setAttribute("nonce", nonce) };
	const rewritten = new HTMLRewriter()
		.on("script", setNonce)
		.on('link[rel="modulepreload"]', setNonce)
		.on('link[rel="preload"][as="script"]', setNonce)
		.transform(response);
	return withHeaders(rewritten, securityHeaders(nonce));
}

/** The headers for a response that isn't a page. */
export function withPlainHeaders(response: Response): Response {
	return withHeaders(response, securityHeaders());
}
