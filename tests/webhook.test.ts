import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { readDelivery, verifySignature } from "@/lib/github/webhook";

const NOW = new Date("2026-12-15T06:00:00Z");
const repository = {
	private: false,
	full_name: "apexsur/arara",
	html_url: "https://github.com/apexsur/arara",
	default_branch: "main",
	owner: { login: "apexsur" },
};
const push = (over = {}) => ({
	ref: "refs/heads/main",
	compare: "https://github.com/apexsur/arara/compare/a...b",
	commits: [
		{ distinct: true, author: { username: "vx9k" } },
		{ distinct: true, author: { username: "someone-else" } },
	],
	repository,
	...over,
});
const read = (kind: string, payload: object) => readDelivery(kind, "id-1", payload, NOW);
const NOTHING = { refresh: false, event: null };

describe("verifySignature", () => {
	const body = new TextEncoder().encode('{"zen":"Design for failure."}').buffer as ArrayBuffer;
	const sign = (secret: string) =>
		`sha256=${createHmac("sha256", secret).update(Buffer.from(body)).digest("hex")}`;

	it("accepts GitHub's signature and nothing else", async () => {
		expect(await verifySignature("s3cret", body, sign("s3cret"))).toBe(true);
		expect(await verifySignature("s3cret", body, sign("other"))).toBe(false);
		expect(await verifySignature("s3cret", body, null)).toBe(false);
		expect(await verifySignature("s3cret", body, "sha256=short")).toBe(false);
	});

	it("refuses everything while no secret is set", async () => {
		expect(await verifySignature("", body, sign("x"))).toBe(false);
	});
});

describe("readDelivery", () => {
	it("shows a push with how many of its commits are vx's", () => {
		expect(read("push", push())).toEqual({
			refresh: true,
			event: {
				id: "id-1",
				at: NOW.toISOString(),
				repo: "apexsur/arara",
				url: "https://github.com/apexsur/arara/compare/a...b",
				kind: "push",
				commits: 1,
			},
		});
	});

	it("refreshes after someone else's push without showing it", () => {
		const commits = [{ distinct: true, author: { username: "someone-else" } }];
		expect(read("push", push({ commits }))).toEqual({ refresh: true, event: null });
	});

	it("ignores branches, private repositories and strangers", () => {
		expect(read("push", push({ ref: "refs/heads/wip" }))).toEqual(NOTHING);
		expect(read("push", push({ repository: { ...repository, private: true } }))).toEqual(NOTHING);
		const owner = { login: "stranger" };
		expect(read("push", push({ repository: { ...repository, owner } }))).toEqual(NOTHING);
		expect(read("ping", { repository })).toEqual(NOTHING);
		expect(read("push", {})).toEqual(NOTHING);
	});

	it("shows releases and new stars, and only refreshes when a star is taken back", () => {
		const release = { tag_name: "v1", html_url: "https://example.com/v1", draft: false };
		expect(read("release", { action: "published", release, repository }).event).toMatchObject({
			kind: "release",
			tag: "v1",
			url: "https://example.com/v1",
		});
		expect(read("release", { action: "edited", release, repository })).toEqual(NOTHING);
		expect(read("star", { action: "created", repository }).event).toMatchObject({ kind: "star" });
		expect(read("star", { action: "deleted", repository })).toEqual({ refresh: true, event: null });
	});
});
