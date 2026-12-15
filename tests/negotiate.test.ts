import { describe, expect, it } from "vitest";
import { markdownPathFor, prefersMarkdown } from "@/lib/negotiate";

describe("prefersMarkdown", () => {
	it.each([
		["text/markdown", true],
		["text/markdown, text/html;q=0.9", true],
		["text/html;q=0.8, text/markdown", true],
		["text/markdown, */*", true],
		["text/markdown;q=0.5, text/html;q=0.5", true],
		["text/html, text/markdown;q=0.5", false],
		["text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", false],
		["text/*", false],
		["*/*", false],
		["text/markdown;q=0", false],
		["", false],
	])("%s → %s", (accept, expected) => {
		expect(prefersMarkdown(accept)).toBe(expected);
	});

	it("browser Accept gets HTML", () => {
		expect(
			prefersMarkdown(
				"text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
			),
		).toBe(false);
	});

	it("no Accept gets HTML", () => {
		expect(prefersMarkdown(null)).toBe(false);
	});
});

describe("markdownPathFor", () => {
	it.each([
		["/", "/md"],
		["/index.md", "/md"],
		["/guestbook", "/md/guestbook"],
		["/guestbook.md", "/md/guestbook"],
		["/work/hemalith", "/md/work/hemalith"],
		["/work/hemalith.md", "/md/work/hemalith"],
		["/work/wt-nix", "/md/work/wt-nix"],
		["/admin", null],
		["/admin.md", null],
		["/api/projects", null],
		["/work", null],
		["/work/a/b", null],
		["/work/Hemalith", null],
		["/md", null],
		["/llms.txt", null],
	])("%s → %s", (path, expected) => {
		expect(markdownPathFor(path)).toBe(expected);
	});
});
