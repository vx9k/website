import { describe, expect, it } from "vitest";
import {
	countByStatus,
	insertNote,
	isPublished,
	listHeld,
	listPublished,
	setStatus,
	validateNote,
} from "@/lib/notes";
import { createTestD1 } from "./helpers/d1";

const form = (fields: Record<string, string>) => {
	const data = new FormData();
	for (const [k, v] of Object.entries(fields)) data.append(k, v);
	return data;
};

describe("validateNote", () => {
	const ok = { name: "Ana", website: "", note: "Nice work." };

	it("accepts a note and trims it", () => {
		expect(validateNote(form({ name: "  Ana ", website: "", note: "  Nice work.\n " }))).toEqual({
			ok: true,
			note: { name: "Ana", website: null, body: "Nice work." },
		});
	});

	it.each([
		["an empty name", "name", { ...ok, name: "" }],
		["a whitespace name", "name", { ...ok, name: "   " }],
		["a 41-character name", "name", { ...ok, name: "a".repeat(41) }],
		["a whitespace-only note", "note", { ...ok, note: " \n\t " }],
		["a 281-character note", "note", { ...ok, note: "a".repeat(281) }],
		["an http:// website", "website", { ...ok, website: "http://k.dev" }],
		["a javascript: website", "website", { ...ok, website: "javascript:alert(1)" }],
		["a website that isn't a URL", "website", { ...ok, website: "https//nope" }],
	])("rejects %s and names the field", (_label, problem, fields) => {
		expect(validateNote(form(fields))).toEqual({ ok: false, problem });
	});

	it("accepts exactly 40 and 280 characters", () => {
		expect(validateNote(form({ ...ok, name: "a".repeat(40), note: "b".repeat(280) })).ok).toBe(
			true,
		);
	});

	it("counts characters, not UTF-16 units", () => {
		expect(validateNote(form({ ...ok, note: "🙂".repeat(280) })).ok).toBe(true);
	});

	it("accepts an https website", () => {
		expect(validateNote(form({ ...ok, website: "https://k.dev" }))).toEqual({
			ok: true,
			note: { name: "Ana", website: "https://k.dev/", body: "Nice work." },
		});
	});

	it("rejects missing fields", () => {
		expect(validateNote(new FormData()).ok).toBe(false);
	});
});

describe("notes in D1", () => {
	const note = (body: string) => ({ name: "Ana", website: null, body });

	it("lists published notes newest first, without held or deleted ones", async () => {
		const db = createTestD1();
		await insertNote(
			db,
			{ ...note("first"), status: "published", reason: null },
			new Date("2026-12-13T10:00:00Z"),
		);
		await insertNote(
			db,
			{ ...note("held"), status: "held", reason: "links" },
			new Date("2026-12-14T10:00:00Z"),
		);
		const third = await insertNote(
			db,
			{ ...note("third"), status: "published", reason: null },
			new Date("2026-12-15T10:00:00Z"),
		);
		const gone = await insertNote(
			db,
			{ ...note("gone"), status: "published", reason: null },
			new Date("2026-12-15T11:00:00Z"),
		);
		await setStatus(db, gone, "deleted");

		const published = await listPublished(db);
		expect(published.map((n) => n.body)).toEqual(["third", "first"]);
		expect(published[0]).toEqual({
			id: third,
			name: "Ana",
			website: null,
			body: "third",
			createdAt: "2026-12-15T10:00:00.000Z",
		});
	});

	it("lists held notes with their reason, and approving publishes one", async () => {
		const db = createTestD1();
		const id = await insertNote(
			db,
			{ ...note("link"), status: "held", reason: "links" },
			new Date(),
		);
		expect((await listHeld(db)).map((n) => [n.body, n.reason])).toEqual([["link", "links"]]);
		await setStatus(db, id, "published");
		expect(await listHeld(db)).toEqual([]);
		expect((await listPublished(db)).map((n) => n.body)).toEqual(["link"]);
	});

	it("knows which notes are on the page", async () => {
		const db = createTestD1();
		const held = await insertNote(
			db,
			{ ...note("a"), status: "held", reason: "links" },
			new Date(),
		);
		expect(await isPublished(db, held)).toBe(false);
		await setStatus(db, held, "published");
		expect(await isPublished(db, held)).toBe(true);
		expect(await isPublished(db, "nope")).toBe(false);
	});

	it("counts each status", async () => {
		const db = createTestD1();
		await insertNote(db, { ...note("a"), status: "published", reason: null }, new Date());
		await insertNote(db, { ...note("b"), status: "published", reason: null }, new Date());
		const c = await insertNote(db, { ...note("c"), status: "held", reason: "hate" }, new Date());
		await insertNote(db, { ...note("d"), status: "held", reason: "links" }, new Date());
		await setStatus(db, c, "deleted");
		expect(await countByStatus(db)).toEqual({ published: 2, held: 1, deleted: 1 });
	});

	it("respects the list limit", async () => {
		const db = createTestD1();
		for (let i = 0; i < 3; i++)
			await insertNote(db, { ...note(`n${i}`), status: "published", reason: null }, new Date());
		expect(await listPublished(db, 2)).toHaveLength(2);
	});
});

describe("the original text of held notes", () => {
	it("keeps the unmasked text for review, and drops it once decided", async () => {
		const db = createTestD1();
		const id = await insertNote(
			db,
			{
				name: "Ana",
				website: null,
				body: "f****** link",
				original: "fucking link",
				status: "held",
				reason: "links",
			},
			new Date(),
		);
		expect((await listHeld(db))[0]?.original).toBe("fucking link");
		await setStatus(db, id, "published");
		const row = await db
			.prepare("SELECT original FROM notes WHERE id = ?")
			.bind(id)
			.first<string | null>("original");
		expect(row).toBeNull();
	});

	it("never stores an original for a published note", async () => {
		const db = createTestD1();
		const id = await insertNote(
			db,
			{
				name: "Ana",
				website: null,
				body: "f****** great",
				original: "fucking great",
				status: "published",
				reason: null,
			},
			new Date(),
		);
		const row = await db
			.prepare("SELECT original FROM notes WHERE id = ?")
			.bind(id)
			.first<string | null>("original");
		expect(row).toBeNull();
	});
});
