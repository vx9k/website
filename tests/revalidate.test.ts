import { describe, expect, it } from "vitest";
import { isAuthorized } from "@/lib/auth/bearer";

const req = (auth?: string) =>
	new Request("https://kthread.dev/api/revalidate", {
		method: "POST",
		headers: auth === undefined ? {} : { authorization: auth },
	});

describe("isAuthorized", () => {
	it("accepts the right bearer secret", () => {
		expect(isAuthorized(req("Bearer s3cret"), "s3cret")).toBe(true);
	});

	it.each([
		["no header", undefined],
		["a wrong secret", "Bearer nope"],
		["a longer secret", "Bearer s3cret-and-more"],
		["another scheme", "Basic s3cret"],
		["an empty bearer", "Bearer "],
	])("rejects %s", (_label, auth) => {
		expect(isAuthorized(req(auth), "s3cret")).toBe(false);
	});

	it("rejects everything when no secret is configured", () => {
		expect(isAuthorized(req("Bearer "), "")).toBe(false);
		expect(isAuthorized(req("Bearer undefined"), undefined)).toBe(false);
	});
});
