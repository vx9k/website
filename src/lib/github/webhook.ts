import type { LiveEvent } from "../live/protocol";
import { ORG } from "../projects";

const OWNERS = new Set(["vx9k", ORG]);

/** Checks GitHub's signature over the raw body, in constant time. */
export async function verifySignature(
	secret: string,
	body: ArrayBuffer,
	header: string | null,
): Promise<boolean> {
	const hex = /^sha256=([0-9a-f]{64})$/.exec(header ?? "")?.[1];
	if (!secret || !hex) return false;
	const key = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["verify"],
	);
	return crypto.subtle.verify("HMAC", key, Uint8Array.fromHex(hex), body);
}

type Payload = {
	action?: string;
	ref?: string;
	compare?: string;
	commits?: { distinct?: boolean; author?: { username?: string } }[];
	release?: { tag_name?: string; html_url?: string; draft?: boolean };
	repository?: {
		private?: boolean;
		full_name?: string;
		html_url?: string;
		default_branch?: string;
		owner?: { login?: string };
	};
};

/** What a delivery means for the site: new figures to fetch, something to show, or neither. */
export type Delivery = { refresh: boolean; event: LiveEvent | null };

/**
 * Reads a webhook delivery. Private repositories are ignored entirely, since the
 * organization's webhook reports those too. A push is shown when it has commits by vx;
 * anyone's push changes the figures.
 */
export function readDelivery(
	kind: string | null,
	id: string,
	payload: Payload,
	now: Date,
): Delivery {
	const nothing: Delivery = { refresh: false, event: null };
	const repo = payload.repository;
	if (repo?.private !== false || !repo.full_name || !repo.html_url) return nothing;
	if (!OWNERS.has(repo.owner?.login ?? "")) return nothing;
	const base = { id, at: now.toISOString(), repo: repo.full_name, url: repo.html_url };

	if (kind === "push") {
		if (payload.ref !== `refs/heads/${repo.default_branch}`) return nothing;
		const mine = (payload.commits ?? []).filter(
			(c) => c.distinct !== false && c.author?.username === "vx9k",
		).length;
		const url = payload.compare ?? repo.html_url;
		return {
			refresh: true,
			event: mine > 0 ? { ...base, url, kind: "push", commits: mine } : null,
		};
	}
	if (kind === "release" && payload.action === "published" && payload.release?.draft === false) {
		const { tag_name: tag, html_url: url } = payload.release;
		return {
			refresh: true,
			event: tag ? { ...base, url: url ?? base.url, kind: "release", tag } : null,
		};
	}
	if (kind === "star") {
		// Taking a star back changes the figure, but isn't something to show.
		const event = payload.action === "created" ? { ...base, kind: "star" as const } : null;
		return { refresh: true, event };
	}
	if (kind === "repository") return { refresh: true, event: null };
	return nothing;
}
