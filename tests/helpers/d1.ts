import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";

/**
 * A D1Database stand-in over node:sqlite, with the repo's migrations applied. It covers
 * what the app uses: prepare, bind, first, all, run and batch (in one transaction).
 */
export function createTestD1(): D1Database {
	const sqlite = new DatabaseSync(":memory:");
	const dir = join(import.meta.dirname, "../../migrations");
	for (const file of readdirSync(dir)
		.filter((f) => f.endsWith(".sql"))
		.sort()) {
		sqlite.exec(readFileSync(join(dir, file), "utf8"));
	}

	const meta = (changes = 0, lastRowId = 0) => ({
		changes,
		last_row_id: lastRowId,
		duration: 0,
		rows_read: 0,
		rows_written: changes,
		changed_db: changes > 0,
		size_after: 0,
	});

	class Statement {
		constructor(
			readonly sql: string,
			readonly params: SQLInputValue[] = [],
		) {}
		bind(...params: unknown[]) {
			return new Statement(this.sql, params as SQLInputValue[]);
		}
		async first<T>(column?: string): Promise<T | null> {
			const row = sqlite.prepare(this.sql).get(...this.params) as
				| Record<string, unknown>
				| undefined;
			if (!row) return null;
			return (column ? row[column] : row) as T;
		}
		async all<T>() {
			const results = sqlite.prepare(this.sql).all(...this.params) as T[];
			return { results, success: true, meta: meta() };
		}
		async run() {
			const info = sqlite.prepare(this.sql).run(...this.params);
			return {
				results: [],
				success: true,
				meta: meta(Number(info.changes), Number(info.lastInsertRowid)),
			};
		}
		async raw() {
			return sqlite
				.prepare(this.sql)
				.all(...this.params)
				.map((row) => Object.values(row as object));
		}
	}

	return {
		prepare: (sql: string) => new Statement(sql),
		async batch(statements: Statement[]) {
			sqlite.exec("BEGIN");
			try {
				const out = [];
				for (const s of statements) {
					out.push(/^\s*select/i.test(s.sql) ? await s.all() : await s.run());
				}
				sqlite.exec("COMMIT");
				return out;
			} catch (error) {
				sqlite.exec("ROLLBACK");
				throw error;
			}
		},
		async exec(sql: string) {
			sqlite.exec(sql);
			return { count: 0, duration: 0 };
		},
	} as unknown as D1Database;
}
