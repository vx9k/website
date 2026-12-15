-- Page views per path and UTC day. No visitor data: just a count.
CREATE TABLE views (
	path TEXT NOT NULL,
	day TEXT NOT NULL,
	count INTEGER NOT NULL DEFAULT 0,
	PRIMARY KEY (path, day)
) WITHOUT ROWID;

-- Guestbook notes. `body` is stored masked; held notes keep the reason they were held.
CREATE TABLE notes (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	website TEXT,
	body TEXT NOT NULL,
	created_at TEXT NOT NULL,
	status TEXT NOT NULL CHECK (status IN ('published', 'held', 'deleted')),
	reason TEXT
);

CREATE INDEX notes_by_status ON notes (status, created_at);

-- When the last moderation alert went out; one row at most.
CREATE TABLE alerts (
	id INTEGER PRIMARY KEY CHECK (id = 1),
	last_sent TEXT
);
