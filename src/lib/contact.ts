import type { Mail } from "./alerts";
import { takeDaily } from "./daily";

export type ContactKind = "job" | "contract";
export type ContactInput = { kind: ContactKind; name: string; email: string; message: string };
/** Which field to look at again; each has its own sentence in the messages. */
export type ContactProblem = "kind" | "name" | "email" | "message";

export const CONTACT_NAME_MAX = 80;
export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 4000;
/** Keeps a flood that gets past Turnstile out of vx's inbox. */
export const CONTACT_PER_DAY = 40;

// Shape only: one @, no spaces or control characters, a dot in the domain. Whether the
// address exists shows when vx answers.
const EMAIL = /^[^\s@<>",;:\\()[\]\p{Cc}]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}$/iu;

const field = (form: FormData, key: string) => {
	const value = form.get(key);
	return typeof value === "string" ? value.trim() : "";
};
const length = (s: string) => [...s].length;

export function validateContact(
	form: FormData,
): { ok: true; contact: ContactInput } | { ok: false; problem: ContactProblem } {
	const kind = field(form, "kind");
	if (kind !== "job" && kind !== "contract") return { ok: false, problem: "kind" };
	// One line, whatever was pasted: the name goes in the email's subject.
	const name = field(form, "name").replace(/[\p{Cc}\s]+/gu, " ");
	if (length(name) < 1 || length(name) > CONTACT_NAME_MAX) return { ok: false, problem: "name" };
	const email = field(form, "email");
	if (!EMAIL.test(email)) return { ok: false, problem: "email" };
	const message = field(form, "message");
	if (length(message) < MESSAGE_MIN || length(message) > MESSAGE_MAX)
		return { ok: false, problem: "message" };
	return { ok: true, contact: { kind, name, email, message } };
}

/** Emails vx a message, with the visitor as the reply address. Nothing of it is stored. */
export async function sendContact(
	deps: { db: D1Database; send: (mail: Mail) => Promise<void>; from: string; to: string },
	contact: ContactInput,
	now: Date,
): Promise<"sent" | "full"> {
	if (!(await takeDaily(deps.db, "contact", CONTACT_PER_DAY, now))) return "full";
	await deps.send({
		from: deps.from,
		to: deps.to,
		replyTo: { name: contact.name, email: contact.email },
		subject: `kthread.dev: a ${contact.kind}, from ${contact.name}`,
		text: [
			contact.message,
			"",
			"--",
			`${contact.name} <${contact.email}>`,
			`About a ${contact.kind}, through the contact form on kthread.dev. Reply to answer them.`,
		].join("\n"),
	});
	return "sent";
}
