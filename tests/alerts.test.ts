import { describe, expect, it, vi } from "vitest";
import { sendQueueAlert } from "@/lib/alerts";
import { createTestD1 } from "./helpers/d1";

type Msg = { from: string; to: string; subject: string; text: string };
const note = { name: "Ana", body: "buy now at https://spam.example", reason: "links" };
const at = (minutes: number) => new Date(Date.UTC(2026, 11, 15, 10, minutes));

function setup(send?: (msg: Msg) => Promise<void>) {
	const sent: Msg[] = [];
	const deps = {
		db: createTestD1(),
		send:
			send ??
			(async (msg: Msg) => {
				sent.push(msg);
			}),
		from: "queue@mail.kthread.dev",
		to: "admin@example.com",
		adminUrl: "https://kthread.dev/admin",
	};
	return { deps, sent };
}

describe("sendQueueAlert", () => {
	it("sends the first alert and remembers when", async () => {
		const { deps, sent } = setup();
		expect(await sendQueueAlert(deps, note, at(0))).toBe("sent");
		expect(sent).toHaveLength(1);
		expect(sent[0]).toMatchObject({
			from: "queue@mail.kthread.dev",
			to: "admin@example.com",
			subject: "Guestbook: a note is waiting",
		});
		const last = await deps.db
			.prepare("SELECT last_sent FROM alerts WHERE id = 1")
			.first<string>("last_sent");
		expect(last).toBe(at(0).toISOString());
	});

	it("sends at most one an hour", async () => {
		const { deps, sent } = setup();
		await sendQueueAlert(deps, note, at(0));
		expect(await sendQueueAlert(deps, note, at(30))).toBe("skipped");
		expect(await sendQueueAlert(deps, note, at(61))).toBe("sent");
		expect(sent).toHaveLength(2);
	});

	it("says what is waiting, why, and where to look", async () => {
		const { deps, sent } = setup();
		await sendQueueAlert(deps, note, at(0));
		expect(sent[0]?.text).toContain("buy now at https://spam.example");
		expect(sent[0]?.text).toContain("links");
		expect(sent[0]?.text).toContain("Ana");
		expect(sent[0]?.text).toContain("https://kthread.dev/admin");
	});

	it("logs a failed send, doesn't throw, and lets the next note try again", async () => {
		const error = vi.spyOn(console, "error").mockImplementation(() => {});
		let fail = true;
		const sent: Msg[] = [];
		const { deps } = setup(async (msg) => {
			if (fail) throw new Error("destination not verified");
			sent.push(msg);
		});
		expect(await sendQueueAlert(deps, note, at(0))).toBe("skipped");
		expect(error).toHaveBeenCalled();
		fail = false;
		expect(await sendQueueAlert(deps, note, at(5))).toBe("sent");
		expect(sent).toHaveLength(1);
	});
});
