export type Mail = {
	from: string;
	to: string;
	replyTo?: { name: string; email: string };
	subject: string;
	text: string;
};

const HOUR_MS = 60 * 60 * 1000;

export type AlertDeps = {
	db: D1Database;
	send: (msg: Mail) => Promise<void>;
	from: string;
	to: string;
	adminUrl: string;
};

/**
 * Emails vx that a note is waiting, at most once an hour. The hour is claimed in one
 * statement, so two notes held at the same moment can't both send; if the send fails,
 * the claim is given back so the next held note can try.
 */
export async function sendQueueAlert(
	deps: AlertDeps,
	note: { name: string; body: string; reason: string },
	now: Date,
): Promise<"sent" | "skipped"> {
	const previous = await deps.db
		.prepare("SELECT last_sent FROM alerts WHERE id = 1")
		.first<string | null>("last_sent");
	const cutoff = new Date(now.getTime() - HOUR_MS).toISOString();
	const claim = await deps.db
		.prepare(
			`INSERT INTO alerts (id, last_sent) VALUES (1, ?1)
			 ON CONFLICT (id) DO UPDATE SET last_sent = ?1
			 WHERE alerts.last_sent IS NULL OR alerts.last_sent <= ?2`,
		)
		.bind(now.toISOString(), cutoff)
		.run();
	if (claim.meta.changes === 0) return "skipped";

	try {
		await deps.send({
			from: deps.from,
			to: deps.to,
			subject: "Guestbook: a note is waiting",
			text: [
				"A note in the guestbook is waiting for a look.",
				"",
				`From: ${note.name}`,
				`Held because: ${note.reason}`,
				"",
				note.body,
				"",
				`Approve or delete it at ${deps.adminUrl}`,
				"",
				"You get at most one of these an hour.",
			].join("\n"),
		});
		return "sent";
	} catch (error) {
		console.error("Couldn't send the guestbook alert", error);
		await deps.db
			.prepare("UPDATE alerts SET last_sent = ? WHERE id = 1 AND last_sent = ?")
			.bind(previous ?? null, now.toISOString())
			.run();
		return "skipped";
	}
}
