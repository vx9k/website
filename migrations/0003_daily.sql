-- How often something with a daily limit happened: answers from the model, contact emails.
-- Only a count for each day; nothing about who asked or wrote.
CREATE TABLE daily (
	name TEXT NOT NULL,
	day TEXT NOT NULL,
	count INTEGER NOT NULL,
	PRIMARY KEY (name, day)
) WITHOUT ROWID;
