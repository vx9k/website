-- OpenNext's D1 tag cache: when each cache tag was last revalidated.
-- Same schema OpenNext's populateCache creates, kept as a migration so local runs
-- and fresh databases have it without a Cloudflare login.
CREATE TABLE IF NOT EXISTS revalidations (
	tag TEXT NOT NULL,
	revalidatedAt INTEGER NOT NULL,
	stale INTEGER,
	expire INTEGER DEFAULT NULL,
	UNIQUE (tag) ON CONFLICT REPLACE
);
