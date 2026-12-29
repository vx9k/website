-- Two published notes for the browser tests to read and react to.
INSERT OR IGNORE INTO notes (id, name, website, body, created_at, status) VALUES
	('0b1c2d3e-0000-4000-8000-000000000001', 'Ana', 'https://example.com/', 'The body simulation is wild.', '2026-12-20T10:00:00.000Z', 'published'),
	('0b1c2d3e-0000-4000-8000-000000000002', 'Bruno', NULL, 'La uso todos los días.', '2026-12-14T10:00:00.000Z', 'published');
