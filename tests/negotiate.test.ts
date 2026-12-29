import { describe, expect, it } from "vitest";
import { markdownPathFor, prefersMarkdown, twinPath } from "@/lib/negotiate";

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
		["/", "/md/en"],
		["/index.md", "/md/en"],
		["/guestbook", "/md/en/guestbook"],
		["/guestbook.md", "/md/en/guestbook"],
		["/activity", "/md/en/activity"],
		["/contact.md", "/md/en/contact"],
		["/search", "/md/en/search"],
		["/work/hemalith", "/md/en/work/hemalith"],
		["/work/hemalith.md", "/md/en/work/hemalith"],
		["/work/wt-nix", "/md/en/work/wt-nix"],
		["/es", "/md/es"],
		["/es.md", "/md/es"],
		["/es/index.md", "/md/es"],
		["/es/activity.md", "/md/es/activity"],
		["/es/work/suros", "/md/es/work/suros"],
		["/index", null],
		["/es/admin", null],
		["/essay", null],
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

describe("twinPath", () => {
	it.each([
		["/", "/index.md"],
		["/es", "/es/index.md"],
		["/activity", "/activity.md"],
		["/es/work/tero", "/es/work/tero.md"],
	])("%s → %s", (path, twin) => {
		expect(twinPath(path)).toBe(twin);
		// Every link to a twin leads to one.
		expect(markdownPathFor(twin)).toBe(markdownPathFor(path));
	});
});
