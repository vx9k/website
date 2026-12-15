import { describe, expect, it } from "vitest";
import { isBot } from "@/lib/bots";
import { parseViewPath, recordView, totalViews, viewsSince } from "@/lib/views";
import { createTestD1 } from "./helpers/d1";

describe("views", () => {
	it("counts two visits to the same path on the same day in one row", async () => {
		const db = createTestD1();
		await recordView(db, "/", "2026-12-15");
		await recordView(db, "/", "2026-12-15");
		const rows = await db.prepare("SELECT path, day, count FROM views").all();
		expect(rows.results).toEqual([{ path: "/", day: "2026-12-15", count: 2 }]);
	});

	it("sums every path and day for the total", async () => {
		const db = createTestD1();
		await recordView(db, "/", "2026-12-14");
		await recordView(db, "/", "2026-12-15");
		await recordView(db, "/guestbook", "2026-12-15");
		expect(await totalViews(db)).toBe(3);
	});

	it("reads zero from an empty table", async () => {
		expect(await totalViews(createTestD1())).toBe(0);
	});

	it("counts only days on or after the given one", async () => {
		const db = createTestD1();
		await recordView(db, "/", "2026-11-30");
		await recordView(db, "/", "2026-12-01");
		await recordView(db, "/work/hemalith", "2026-12-15");
		expect(await viewsSince(db, "2026-12-01")).toBe(2);
	});
});

describe("isBot", () => {
	it.each([
		["Googlebot/2.1 (+http://www.google.com/bot.html)", true],
		["Mozilla/5.0 (compatible; bingbot/2.0)", true],
		["curl/8.11.0", true],
		[
			"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/140.0 Safari/537.36",
			true,
		],
		[
			"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
			false,
		],
		[
			"Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1",
			false,
		],
		["", true],
	])("%s → %s", (ua, expected) => {
		expect(isBot(ua)).toBe(expected);
	});

	it("treats a missing user agent as a bot", () => {
		expect(isBot(null)).toBe(true);
	});
});

describe("parseViewPath", () => {
	it("accepts a site path", () => {
		expect(parseViewPath({ path: "/work/hemalith" })).toBe("/work/hemalith");
	});

	it.each([
		["a path without a leading slash", { path: "work" }],
		["a full URL", { path: "https://evil.example/" }],
		["a protocol-relative URL", { path: "//evil.example/" }],
		["a path over 200 characters", { path: `/${"a".repeat(200)}` }],
		["a missing path", {}],
		["a non-string path", { path: 42 }],
		["a non-object body", "/"],
		["null", null],
	])("rejects %s", (_label, body) => {
		expect(parseViewPath(body)).toBeNull();
	});
});
