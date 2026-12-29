import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LOCALES } from "@/lib/i18n";
import { ALSO_PUBLIC, artOf, getProject, getProjects, sourceOf } from "@/lib/projects";
// @ts-expect-error: a plain .mjs build script without types.
import { generate } from "../scripts/content.mjs";
// @ts-expect-error: a plain .mjs build script without types.
import { generate as generateHarpia } from "../scripts/harpia.mjs";

describe("projects", () => {
	it("lists the six projects, Hemalith first", () => {
		expect(getProjects().map((p) => p.slug)).toEqual([
			"hemalith",
			"arara",
			"tero",
			"suros",
			"hornero",
			"wt-nix",
		]);
	});

	it("finds a project by slug and knows where its repo is", () => {
		const suros = getProject("suros");
		expect(suros && sourceOf(suros)).toBe("https://github.com/apexsur/surOS");
		expect(getProject("nope")).toBeUndefined();
	});

	it("only lists repos of vx and of apex.sur", () => {
		for (const p of getProjects()) expect(["vx9k", "apexsur"]).toContain(p.owner);
		expect([...ALSO_PUBLIC]).toEqual(["nix", "dots", "nvim"]);
	});

	it.each(getProjects())(
		"$title has its text in both languages, and a picture by night and by day",
		(p) => {
			for (const locale of LOCALES) {
				const { alt, description, bodyMarkdown, bodyHtml } = p.text[locale];
				for (const text of [alt, description, bodyMarkdown, bodyHtml])
					expect(text.trim()).not.toBe("");
				// Nothing is left to be written, and nothing uses an em dash.
				expect(`${description} ${bodyMarkdown} ${alt}`).not.toMatch(/\[[^\]]*here\.?\](?!\()|—/);
			}
			expect(p.text.es.bodyMarkdown).not.toBe(p.text.en.bodyMarkdown);
			for (const time of ["night", "day"] as const)
				expect(existsSync(`public${artOf(p.slug, time)}`)).toBe(true);
		},
	);

	it("keeps the committed generated files in step with their sources", () => {
		const { projects, passages } = generate();
		expect(readFileSync("src/generated/projects.ts", "utf8")).toBe(projects);
		expect(readFileSync("src/generated/passages.ts", "utf8")).toBe(passages);
		expect(readFileSync("src/generated/harpia.css", "utf8")).toBe(generateHarpia());
	});
});
