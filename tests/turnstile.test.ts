import { describe, expect, it, vi } from "vitest";
import { verifyTurnstile } from "@/lib/turnstile";

const answering = (json: unknown, status = 200) =>
	vi.fn(async (_url: string | URL | Request, _init?: RequestInit) =>
		Response.json(json, { status }),
	);

describe("verifyTurnstile", () => {
	it("passes when siteverify says success", async () => {
		const fetchImpl = answering({ success: true });
		expect(await verifyTurnstile("secret", "token", fetchImpl as unknown as typeof fetch)).toBe(
			true,
		);
		const [url, init] = fetchImpl.mock.calls[0] ?? [];
		expect(String(url)).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
		expect(init?.method).toBe("POST");
		const sent = init?.body as FormData;
		expect(sent.get("secret")).toBe("secret");
		expect(sent.get("response")).toBe("token");
	});

	it("fails when siteverify says no", async () => {
		const fetchImpl = answering({ success: false, "error-codes": ["invalid-input-response"] });
		expect(await verifyTurnstile("secret", "token", fetchImpl as unknown as typeof fetch)).toBe(
			false,
		);
	});

	it("fails when siteverify answers with an error status", async () => {
		const fetchImpl = answering({ success: true }, 500);
		expect(await verifyTurnstile("secret", "token", fetchImpl as unknown as typeof fetch)).toBe(
			false,
		);
	});

	it("fails on a network error", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const fetchImpl = vi.fn(async () => {
			throw new Error("network down");
		});
		expect(await verifyTurnstile("secret", "token", fetchImpl as unknown as typeof fetch)).toBe(
			false,
		);
	});

	it("fails an empty or oversized token without a request", async () => {
		const fetchImpl = answering({ success: true });
		expect(await verifyTurnstile("secret", "", fetchImpl as unknown as typeof fetch)).toBe(false);
		expect(
			await verifyTurnstile("secret", "x".repeat(2049), fetchImpl as unknown as typeof fetch),
		).toBe(false);
		expect(fetchImpl).not.toHaveBeenCalled();
	});
});
