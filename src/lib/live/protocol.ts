/** What the Live object and an open page say to each other over the socket. */
export const REACTIONS = ["heart", "smile", "bolt"] as const;
export type Reaction = (typeof REACTIONS)[number];
/** How often a note got a reaction. */
export type ReactionCount = { note: string; reaction: Reaction; count: number };

/** Something that just happened on GitHub. `id` is GitHub's own delivery id. */
export type LiveEvent = {
	id: string;
	at: string;
	/** `owner/name` */
	repo: string;
	url: string;
} & ({ kind: "push"; commits: number } | { kind: "release"; tag: string } | { kind: "star" });

export type ServerMessage =
	| {
			type: "hello";
			here: number;
			events: LiveEvent[];
			reactions: ReactionCount[];
	  }
	| { type: "here"; here: number }
	| { type: "event"; event: LiveEvent }
	| ({ type: "reaction" } & ReactionCount);

export type ClientMessage = { type: "react"; note: string; reaction: Reaction };

// A guestbook note's id is a UUID.
const NOTE_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Reads a visitor's message, or null when it isn't one. Nothing else is accepted. */
export function parseClientMessage(raw: unknown): ClientMessage | null {
	if (typeof raw !== "string" || raw.length > 200) return null;
	let data: unknown;
	try {
		data = JSON.parse(raw);
	} catch {
		return null;
	}
	if (typeof data !== "object" || data === null) return null;
	const { type, note, reaction } = data as Record<string, unknown>;
	if (type !== "react" || typeof note !== "string" || !NOTE_ID.test(note)) return null;
	if (!REACTIONS.includes(reaction as Reaction)) return null;
	return { type, note, reaction: reaction as Reaction };
}
