import { describe, expect, it } from "vitest";
import { makeNonce, securityHeaders } from "@/lib/headers";

const directives = (csp: string) =>
	Object.fromEntries(
		csp
			.split(";")
			.map((d) => d.trim())
			.filter(Boolean)
			.map((d) => {
				const [name = "", ...values] = d.split(/\s+/);
				return [name, values.join(" ")];
			}),
	);

describe("securityHeaders", () => {
	const headers = securityHeaders("abc123");
	const csp = directives(headers["Content-Security-Policy"] ?? "");

	it("allows scripts only by nonce, with strict-dynamic", () => {
		expect(csp["script-src"]).toBe("'nonce-abc123' 'strict-dynamic'");
		expect(headers["Content-Security-Policy"]).not.toMatch(/script-src[^;]*'unsafe-inline'/);
	});

	it("locks everything else down to the site, Turnstile and Web Analytics", () => {
		expect(csp["default-src"]).toBe("'self'");
		expect(csp["frame-src"]).toBe("https://challenges.cloudflare.com");
		expect(csp["connect-src"]).toBe("'self' https://cloudflareinsights.com");
		expect(csp["img-src"]).toBe("'self' data:");
		expect(csp["base-uri"]).toBe("'none'");
		expect(csp["form-action"]).toBe("'self'");
		expect(csp["frame-ancestors"]).toBe("'none'");
		expect(csp["object-src"]).toBe("'none'");
	});

	it("sets the transport, sniffing, framing, referrer and opener headers", () => {
		expect(headers).toMatchObject({
			"Strict-Transport-Security": "max-age=63072000; includeSubDomains",
			"X-Content-Type-Options": "nosniff",
			"X-Frame-Options": "DENY",
			"Referrer-Policy": "strict-origin-when-cross-origin",
			"Cross-Origin-Opener-Policy": "same-origin",
		});
		expect(headers["Strict-Transport-Security"]).not.toContain("preload");
	});

	it("turns off powerful features", () => {
		const policy = headers["Permissions-Policy"] ?? "";
		for (const feature of [
			"camera",
			"microphone",
			"geolocation",
			"payment",
			"usb",
			"browsing-topics",
		]) {
			expect(policy).toContain(`${feature}=()`);
		}
	});

	it("gives responses without a nonce a CSP that runs nothing", () => {
		const plain = securityHeaders();
		expect(directives(plain["Content-Security-Policy"] ?? "")["default-src"]).toBe("'none'");
		expect(plain["X-Content-Type-Options"]).toBe("nosniff");
	});
});

describe("makeNonce", () => {
	it("makes 16 random bytes in base64, different each time", () => {
		const a = makeNonce();
		const b = makeNonce();
		expect(Buffer.from(a, "base64")).toHaveLength(16);
		expect(a).not.toBe(b);
	});
});

describe("public/_headers", () => {
	it("gives static files the same headers as other non-page responses", async () => {
		const { readFileSync } = await import("node:fs");
		// The first block, for every path; later blocks add per-file headers.
		const [block = ""] = readFileSync("public/_headers", "utf8").split("\n\n");
		const lines = block.split("\n");
		expect(lines[0]).toBe("/*");
		const fileHeaders = Object.fromEntries(
			lines
				.slice(1)
				.filter((l) => l.trim() && !l.trim().startsWith("#"))
				.map((l) => {
					const i = l.indexOf(":");
					return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
				}),
		);
		expect(fileHeaders).toEqual(securityHeaders());
	});
});
