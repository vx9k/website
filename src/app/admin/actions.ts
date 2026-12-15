"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { isAdmin } from "@/lib/admin-guard";
import { GUESTBOOK_TAG, setStatus } from "@/lib/notes";

async function decide(id: string, status: "published" | "deleted"): Promise<void> {
	const { env } = getCloudflareContext();
	// Actions are reachable by POST on their own, so each one checks for itself.
	if (!(await isAdmin(await headers(), env))) throw new Error("Not allowed");
	await setStatus(env.DB, id, status);
	updateTag(GUESTBOOK_TAG);
}

export async function approveNote(id: string): Promise<void> {
	await decide(id, "published");
}

export async function deleteNote(id: string): Promise<void> {
	await decide(id, "deleted");
}
