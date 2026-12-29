import { describe, expect, it } from "vitest";
import { alternates, getMessages, localePath, splitLocale } from "@/lib/i18n";

/** Every key with the kind of value it has, so the two languages can be compared. */
function shape(value: unknown, path = ""): string[] {
	if (typeof value !== "object" || value === null) return [`${path}: ${typeof value}`];
	return Object.entries(value).flatMap(([key, v]) => shape(v, `${path}/${key}`));
}
function strings(value: unknown): string[] {
	if (typeof value === "string") return [value];
	return typeof value === "object" && value !== null ? Object.values(value).flatMap(strings) : [];
}

describe("messages", () => {
	it("has the same keys in both languages", () => {
		expect(shape(getMessages("es"))).toEqual(shape(getMessages("en")));
	});

	it.each(["en", "es"] as const)("follows the site's voice in %s", (locale) => {
		for (const text of strings(getMessages(locale))) {
			expect(text.trim()).not.toBe("");
			expect(text).not.toMatch(/[—!¡]/);
		}
	});

	it("counts one and many", () => {
		expect(getMessages("en").project.commits(1)).toBe("1 commit by vx");
		expect(getMessages("en").project.commits(2559)).toBe("2,559 commits by vx");
		expect(getMessages("es").footer.views(1)).toBe("1 visita");
		expect(getMessages("es").footer.views(12559)).toBe("12.559 visitas");
	});
});

describe("paths", () => {
	it.each([
		["/", "/es"],
		["/#work", "/es#work"],
		["/activity", "/es/activity"],
		["/work/hemalith#physics", "/es/work/hemalith#physics"],
	])("%s is %s in Spanish", (path, es) => {
		expect(localePath("en", path)).toBe(path);
		expect(localePath("es", path)).toBe(es);
	});

	it("reads the language back from a path", () => {
		expect(splitLocale("/es")).toEqual({ locale: "es", path: "/" });
		expect(splitLocale("/es/activity")).toEqual({ locale: "es", path: "/activity" });
		expect(splitLocale("/essay")).toEqual({ locale: "en", path: "/essay" });
	});

	it("gives a page its address in every language", () => {
		expect(alternates("es", "/contact")).toEqual({
			canonical: "/es/contact",
			languages: { en: "/contact", es: "/es/contact", "x-default": "/contact" },
		});
	});
});
