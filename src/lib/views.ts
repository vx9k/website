const MAX_PATH = 200;

/** The path from a beacon body, or null when it isn't a plain site path. */
export function parseViewPath(body: unknown): string | null {
	if (typeof body !== "object" || body === null || !("path" in body)) return null;
	const { path } = body;
	if (typeof path !== "string" || path.length > MAX_PATH) return null;
	if (!path.startsWith("/") || path.startsWith("//")) return null;
	return path;
}

export async function recordView(db: D1Database, path: string, day: string): Promise<void> {
	await db
		.prepare(
			"INSERT INTO views (path, day, count) VALUES (?, ?, 1) ON CONFLICT (path, day) DO UPDATE SET count = count + 1",
		)
		.bind(path, day)
		.run();
}

export async function totalViews(db: D1Database): Promise<number> {
	return (
		(await db.prepare("SELECT COALESCE(SUM(count), 0) AS n FROM views").first<number>("n")) ?? 0
	);
}

export async function viewsSince(db: D1Database, day: string): Promise<number> {
	return (
		(await db
			.prepare("SELECT COALESCE(SUM(count), 0) AS n FROM views WHERE day >= ?")
			.bind(day)
			.first<number>("n")) ?? 0
	);
}
