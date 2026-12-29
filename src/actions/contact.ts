"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { sendContact, validateContact } from "@/lib/contact";
import { emailSender } from "@/lib/email";
import { verifyTurnstile } from "@/lib/turnstile";
import type { ContactState } from "./state";

/** Sends vx a message: validate, check Turnstile, then email it. Nothing of it is stored. */
export async function contactVx(_prev: ContactState, form: FormData): Promise<ContactState> {
	const valid = validateContact(form);
	if (!valid.ok) return { code: valid.problem };

	const { env } = getCloudflareContext();
	const token = form.get("cf-turnstile-response");
	if (!(await verifyTurnstile(env.TURNSTILE_SECRET, typeof token === "string" ? token : "")))
		return { code: "human" };

	try {
		const code = await sendContact(
			{
				db: env.DB,
				send: emailSender(env.EMAIL),
				from: env.CONTACT_FROM,
				to: env.ADMIN_EMAIL,
			},
			valid.contact,
			new Date(),
		);
		return { code };
	} catch (error) {
		console.error("Couldn't send a contact message", error);
		return { code: "failed" };
	}
}
