-- The unmasked text of a held note, so vx can judge it. Cleared once the note is
-- approved or deleted; published notes never keep it.
ALTER TABLE notes ADD COLUMN original TEXT;
