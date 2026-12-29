/**
 * Takes one of today's uses of a limited feature, or returns false when they are spent.
 * One statement, so two requests at the same moment can't both take the last one.
 */
export async function takeDaily(
	db: D1Database,
	name: "ask" | "contact",
	limit: number,
	now: Date,
): Promise<boolean> {
	const result = await db
		.prepare(
			`INSERT INTO daily (name, day, count) VALUES (?1, ?2, 1)
			 ON CONFLICT (name, day) DO UPDATE SET count = count + 1 WHERE count < ?3`,
		)
		.bind(name, now.toISOString().slice(0, 10), limit)
		.run();
	return result.meta.changes > 0;
}
