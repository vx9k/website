import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALSO_PUBLIC, getProject, getProjects } from "@/lib/projects";
// @ts-expect-error: a plain .mjs build script without types.
import { generate } from "../scripts/content.mjs";

describe("projects", () => {
	it("lists Hemalith first, then wt-nix", () => {
		expect(getProjects().map((p) => p.slug)).toEqual(["hemalith", "wt-nix"]);
	});

	it("finds a project by slug", () => {
		expect(getProject("wt-nix")?.repo).toBe("wt-nix");
		expect(getProject("nope")).toBeUndefined();
	});

	it("only lists vx's own public repos", () => {
		for (const p of getProjects()) expect(["hemalith", "wt-nix"]).toContain(p.repo);
		expect([...ALSO_PUBLIC]).toEqual(["nix", "dots", "nvim"]);
	});

	it("gives every banner and screenshot real alt text", () => {
		for (const p of getProjects()) {
			expect(p.banner.alt.trim()).not.toBe("");
			for (const s of p.screenshots) expect(s.alt.trim()).not.toBe("");
		}
	});

	it("uses the GitHub descriptions word for word", () => {
		expect(getProject("hemalith")?.description).toBe(
			"A voxel sandbox written from scratch in C11 and Vulkan, with physics that tries to behave like the real world, a simulated human body instead of a health bar, and a renderer tuned for low-end hardware.",
		);
		expect(getProject("wt-nix")?.description).toBe(
			"War Thunder for NixOS: flake wrapping Gaijin's official Linux launcher (no redistribution)",
		);
	});

	it("keeps the committed generated file in step with content/projects", () => {
		const committed = readFileSync("src/generated/projects.ts", "utf8");
		expect(generate()).toBe(committed);
	});
});
