import { describe, expect, it, vi } from "vitest";
import { classify, type Verdict } from "@/lib/moderation/classify";
import { moderate, moderateNote } from "@/lib/moderation/moderate";
import { maskProfanity } from "@/lib/moderation/profanity";

const fakeAi = (output: unknown) => {
	const run = vi.fn(async () => output);
	return { ai: { run } as unknown as Ai, run };
};

describe("maskProfanity", () => {
	it("masks a whole profane word, keeping its first letter", () => {
		expect(maskProfanity("this is fucking great")).toBe("this is f****** great");
	});

	it("leaves clean text alone", () => {
		expect(maskProfanity("Lovely site, the voxel work is great.")).toBe(
			"Lovely site, the voxel work is great.",
		);
	});

	it("doesn't mask words that only contain a profane string", () => {
		expect(maskProfanity("A classic assessment in Scunthorpe")).toBe(
			"A classic assessment in Scunthorpe",
		);
	});
});

describe("classify", () => {
	it("reads a plain safe", async () => {
		const { ai, run } = fakeAi({ response: "safe" });
		expect(await classify(ai, "hello")).toEqual({ safe: true });
		expect(run).toHaveBeenCalledWith("@cf/meta/llama-guard-3-8b", {
			messages: [{ role: "user", content: "hello" }],
		});
	});

	it("reads unsafe with a category code", async () => {
		const { ai } = fakeAi({ response: "unsafe\nS10" });
		expect(await classify(ai, "…")).toEqual({ safe: false, category: "hate" });
	});

	it("reads the structured form too", async () => {
		const { ai } = fakeAi({ response: { safe: false, categories: ["S1"] } });
		expect(await classify(ai, "…")).toEqual({ safe: false, category: "violent crimes" });
		const { ai: safeAi } = fakeAi({ response: { safe: true, categories: [] } });
		expect(await classify(safeAi, "…")).toEqual({ safe: true });
	});

	it("names an unknown code plainly", async () => {
		const { ai } = fakeAi({ response: "unsafe\nS99" });
		expect(await classify(ai, "…")).toEqual({ safe: false, category: "unsafe" });
	});

	it("throws on an answer it can't read", async () => {
		const { ai } = fakeAi({ response: "maybe" });
		await expect(classify(ai, "…")).rejects.toThrow();
	});
});

describe("moderate", () => {
	const safe = async (): Promise<Verdict> => ({ safe: true });

	it("publishes clean text", async () => {
		expect(await moderate("Nice work on wt-nix.", { classify: safe })).toEqual({
			status: "published",
			reason: null,
			body: "Nice work on wt-nix.",
		});
	});

	it("publishes mild profanity masked", async () => {
		expect(await moderate("this is fucking great", { classify: safe })).toEqual({
			status: "published",
			reason: null,
			body: "this is f****** great",
		});
	});

	it("holds what the classifier calls unsafe, with its category", async () => {
		const result = await moderate("…", {
			classify: async () => ({ safe: false, category: "hate" }),
		});
		expect(result).toMatchObject({ status: "held", reason: "hate" });
	});

	it.each(["see https://example.com", "see http://example.com", "go to www.example.com"])(
		"holds a note with a link: %s",
		async (body) => {
			expect(await moderate(body, { classify: safe })).toMatchObject({
				status: "held",
				reason: "links",
			});
		},
	);

	it("holds a profane note that also has a link", async () => {
		expect(await moderate("fucking deal at https://spam.example", { classify: safe })).toEqual({
			status: "held",
			reason: "links",
			body: "f****** deal at https://spam.example",
		});
	});

	it("holds when the classifier throws", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const result = await moderate("hello", {
			classify: async () => {
				throw new Error("over the daily allowance");
			},
		});
		expect(result).toEqual({ status: "held", reason: "unchecked", body: "hello" });
	});

	it("gives the classifier the original, unmasked text", async () => {
		const seen: string[] = [];
		await moderate("this is fucking great", {
			classify: async (text) => {
				seen.push(text);
				return { safe: true };
			},
		});
		expect(seen).toEqual(["this is fucking great"]);
	});
});

describe("moderateNote", () => {
	const safe = async (): Promise<Verdict> => ({ safe: true });

	it("masks profanity in the name as well as the note", async () => {
		expect(await moderateNote({ name: "fucking ana", body: "hello" }, { classify: safe })).toEqual({
			status: "published",
			reason: null,
			name: "f****** ana",
			body: "hello",
		});
	});

	it("holds a note whose name is a link", async () => {
		expect(
			await moderateNote({ name: "www.spam.example", body: "hi" }, { classify: safe }),
		).toMatchObject({
			status: "held",
			reason: "links",
		});
	});

	it("shows the classifier the name too", async () => {
		const classify = vi.fn(
			async (_text: string): Promise<Verdict> => ({ safe: false, category: "hate" }),
		);
		const result = await moderateNote({ name: "a slur", body: "hello" }, { classify });
		expect(classify.mock.calls[0]?.[0]).toContain("a slur");
		expect(result).toMatchObject({ status: "held", reason: "hate" });
	});
});
