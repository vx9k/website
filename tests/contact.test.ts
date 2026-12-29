import { describe, expect, it } from "vitest";
import type { Mail } from "@/lib/alerts";
import { CONTACT_PER_DAY, sendContact, validateContact } from "@/lib/contact";
import { takeDaily } from "@/lib/daily";
import { createTestD1 } from "./helpers/d1";

const form = (fields: Record<string, string>) => {
	const data = new FormData();
	for (const [k, v] of Object.entries(fields)) data.append(k, v);
	return data;
};
const ok = {
	kind: "contract",
	name: "Ana",
	email: "ana@example.com",
	message: "We need a compositor.",
};
const NOW = new Date("2026-12-15T10:00:00Z");

describe("validateContact", () => {
	it("accepts a message and trims it", () => {
		expect(validateContact(form({ ...ok, name: "  Ana\n ", email: " ana@example.com " }))).toEqual({
			ok: true,
			contact: ok,
		});
	});

	it.each([
		["no kind", "kind", { ...ok, kind: "" }],
		["another kind", "kind", { ...ok, kind: "spam" }],
		["no name", "name", { ...ok, name: " " }],
		["a very long name", "name", { ...ok, name: "a".repeat(81) }],
		["no address", "email", { ...ok, email: "" }],
		["an address without a domain", "email", { ...ok, email: "ana@localhost" }],
		["two addresses", "email", { ...ok, email: "a@example.com, b@example.com" }],
		[
			"an address with a line break",
			"email",
			{ ...ok, email: "a@example.com\nBcc: b@example.com" },
		],
		["a very short message", "message", { ...ok, message: "Hi" }],
		["a very long message", "message", { ...ok, message: "a".repeat(4001) }],
	])("rejects %s and names the field", (_label, problem, fields) => {
		expect(validateContact(form(fields))).toEqual({ ok: false, problem });
	});

	it("keeps the subject on one line, whatever the name is", () => {
		const result = validateContact(form({ ...ok, name: "Ana\r\nBcc: x@example.com" }));
		expect(result.ok && result.contact.name).toBe("Ana Bcc: x@example.com");
	});
});

describe("sendContact", () => {
	const setup = () => {
		const sent: Mail[] = [];
		const send = async (mail: Mail) => void sent.push(mail);
		const from = "contact@mail.kthread.dev";
		return { sent, deps: { db: createTestD1(), send, from, to: "admin@example.com" } };
	};
	const contact = { ...ok, kind: "contract" as const };

	it("emails vx, so that replying answers the visitor", async () => {
		const { sent, deps } = setup();
		expect(await sendContact(deps, contact, NOW)).toBe("sent");
		expect(sent).toHaveLength(1);
		expect(sent[0]).toMatchObject({
			from: "contact@mail.kthread.dev",
			to: "admin@example.com",
			replyTo: { name: "Ana", email: "ana@example.com" },
			subject: "kthread.dev: a contract, from Ana",
		});
		expect(sent[0]?.text).toContain("We need a compositor.");
	});

	it("stops at the day's limit", async () => {
		const { sent, deps } = setup();
		for (let i = 0; i < CONTACT_PER_DAY; i++) await sendContact(deps, contact, NOW);
		expect(await sendContact(deps, contact, NOW)).toBe("full");
		expect(sent).toHaveLength(CONTACT_PER_DAY);
	});
});

describe("takeDaily", () => {
	it("gives out so many a day, each feature on its own", async () => {
		const db = createTestD1();
		const take = (name: "ask" | "contact", now = NOW) => takeDaily(db, name, 2, now);
		expect([await take("ask"), await take("ask"), await take("ask")]).toEqual([true, true, false]);
		expect(await take("contact")).toBe(true);
		expect(await take("ask", new Date("2026-12-16T00:00:00Z"))).toBe(true);
	});
});
