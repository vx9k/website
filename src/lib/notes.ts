export type NoteInput = { name: string; website: string | null; body: string };
export type PublishedNote = NoteInput & { id: string; createdAt: string };
type Status = "published" | "held" | "deleted";

export const NAME_MAX = 40;
export const NOTE_MAX = 280;
const WEBSITE_MAX = 200;

/** The cache tag on the guestbook page; revalidated whenever the published list changes. */
export const GUESTBOOK_TAG = "guestbook";

// Characters as people count them (code points), not UTF-16 units.
const length = (s: string) => [...s].length;
const field = (form: FormData, key: string) => {
	const value = form.get(key);
	return typeof value === "string" ? value.trim() : "";
};

/** Which field to look at again; each has its own sentence in the messages. */
export type NoteProblem = "name" | "note" | "website";

export function validateNote(
	form: FormData,
): { ok: true; note: NoteInput } | { ok: false; problem: NoteProblem } {
	const name = field(form, "name");
	const website = field(form, "website");
	const body = field(form, "note");

	if (length(name) < 1 || length(name) > NAME_MAX) {
		return { ok: false, problem: "name" };
	}
	if (length(body) < 1 || length(body) > NOTE_MAX) {
		return { ok: false, problem: "note" };
	}
	let url: string | null = null;
	if (website) {
		let parsed: URL | null = null;
		try {
			parsed = new URL(website);
		} catch {}
		if (
			parsed?.protocol !== "https:" ||
			!parsed.hostname.includes(".") ||
			website.length > WEBSITE_MAX
		) {
			return { ok: false, problem: "website" };
		}
		url = parsed.href;
	}
	return { ok: true, note: { name, website: url, body } };
}

export async function insertNote(
	db: D1Database,
	note: NoteInput & { status: "published" | "held"; reason: string | null; original?: string },
	now: Date,
): Promise<string> {
	const id = crypto.randomUUID();
	// Only a held note keeps its unmasked text, for review.
	const original = note.status === "held" ? (note.original ?? null) : null;
	await db
		.prepare(
			"INSERT INTO notes (id, name, website, body, created_at, status, reason, original) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
		)
		.bind(
			id,
			note.name,
			note.website,
			note.body,
			now.toISOString(),
			note.status,
			note.reason,
			original,
		)
		.run();
	return id;
}

type Row = {
	id: string;
	name: string;
	website: string | null;
	body: string;
	created_at: string;
	reason: string;
	original: string | null;
};
const toNote = (r: Row): PublishedNote => ({
	id: r.id,
	name: r.name,
	website: r.website,
	body: r.body,
	createdAt: r.created_at,
});

export async function listPublished(db: D1Database, limit = 100): Promise<PublishedNote[]> {
	const { results } = await db
		.prepare(
			"SELECT id, name, website, body, created_at FROM notes WHERE status = 'published' ORDER BY created_at DESC, rowid DESC LIMIT ?",
		)
		.bind(limit)
		.all<Row>();
	return results.map(toNote);
}

export type HeldNote = PublishedNote & { reason: string; original: string };

export async function listHeld(db: D1Database): Promise<HeldNote[]> {
	const { results } = await db
		.prepare(
			"SELECT id, name, website, body, created_at, reason, original FROM notes WHERE status = 'held' ORDER BY created_at ASC",
		)
		.all<Row>();
	return results.map((r) => ({
		...toNote(r),
		reason: r.reason ?? "held",
		original: r.original ?? r.body,
	}));
}

/** Whether a note is on the page, so reactions can't be counted for anything else. */
export async function isPublished(db: D1Database, id: string): Promise<boolean> {
	const row = await db
		.prepare("SELECT 1 AS n FROM notes WHERE id = ? AND status = 'published'")
		.bind(id)
		.first<number>("n");
	return row === 1;
}

export async function setStatus(
	db: D1Database,
	id: string,
	status: "published" | "deleted",
): Promise<void> {
	await db
		.prepare("UPDATE notes SET status = ?, original = NULL WHERE id = ?")
		.bind(status, id)
		.run();
}

export async function countByStatus(db: D1Database): Promise<Record<Status, number>> {
	const { results } = await db
		.prepare("SELECT status, COUNT(*) AS n FROM notes GROUP BY status")
		.all<{ status: Status; n: number }>();
	const counts: Record<Status, number> = { published: 0, held: 0, deleted: 0 };
	for (const { status, n } of results) counts[status] = n;
	return counts;
}
