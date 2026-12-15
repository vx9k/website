"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { updateTag } from "next/cache";
import { sendQueueAlert } from "@/lib/alerts";
import { emailSender } from "@/lib/email";
import { classify } from "@/lib/moderation/classify";
import { moderateNote } from "@/lib/moderation/moderate";
import { GUESTBOOK_TAG, insertNote, validateNote } from "@/lib/notes";
import { verifyTurnstile } from "@/lib/turnstile";
import {
	FAILED_MESSAGE,
	HELD_MESSAGE,
	NOT_HUMAN_MESSAGE,
	PUBLISHED_MESSAGE,
	type SignState,
} from "./state";

/** Signs the guestbook: validate, check Turnstile, moderate, store, then refresh or alert. */
export async function signGuestbook(_prev: SignState, form: FormData): Promise<SignState> {
	const valid = validateNote(form);
	if (!valid.ok) return { state: "error", message: valid.error };

	const { env, ctx } = getCloudflareContext();
	const token = form.get("cf-turnstile-response");
	if (!(await verifyTurnstile(env.TURNSTILE_SECRET, typeof token === "string" ? token : ""))) {
		return { state: "error", message: NOT_HUMAN_MESSAGE };
	}

	const result = await moderateNote(valid.note, { classify: (text) => classify(env.AI, text) });
	const now = new Date();
	try {
		await insertNote(
			env.DB,
			{
				...valid.note,
				name: result.name,
				body: result.body,
				original: valid.note.body,
				status: result.status,
				reason: result.reason,
			},
			now,
		);
	} catch (error) {
		console.error("Couldn't store a guestbook note", error);
		return { state: "error", message: FAILED_MESSAGE };
	}

	if (result.status === "published") {
		updateTag(GUESTBOOK_TAG);
		return { state: "published", message: PUBLISHED_MESSAGE };
	}
	// The alert can finish after the visitor has their answer.
	const alert = sendQueueAlert(
		{
			db: env.DB,
			send: emailSender(env.EMAIL),
			from: env.ALERT_FROM,
			to: env.ADMIN_EMAIL,
			adminUrl: new URL("/admin", env.SITE_URL).href,
		},
		{ name: valid.note.name, body: valid.note.body, reason: result.reason ?? "held" },
		now,
	);
	ctx.waitUntil(alert.catch((error) => console.error("Couldn't send the alert", error)));
	return { state: "held", message: HELD_MESSAGE };
}
