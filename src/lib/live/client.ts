import { useSyncExternalStore } from "react";
import type { ClientMessage, LiveEvent, Reaction, ServerMessage } from "./protocol";

export type LiveState = {
	/** Null until the first answer, and whenever the connection is down. */
	here: number | null;
	events: LiveEvent[];
	/** How often each note got each reaction, by `reactionKey`. */
	reactions: ReadonlyMap<string, number>;
	/** The reactions sent from this page, by `reactionKey`. */
	mine: ReadonlySet<string>;
};

export const reactionKey = (note: string, reaction: Reaction) => `${note} ${reaction}`;

const EMPTY: LiveState = { here: null, events: [], reactions: new Map(), mine: new Set() };
const MAX_EVENTS = 20;
const HIDDEN_MS = 60_000;
const MAX_WAIT_MS = 60_000;

let state = EMPTY;
let socket: WebSocket | null = null;
let failures = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
let started = false;
const listeners = new Set<() => void>();

function update(patch: Partial<LiveState>): void {
	state = { ...state, ...patch };
	for (const listener of listeners) listener();
}

export function receive(message: ServerMessage, before: LiveState): Partial<LiveState> {
	switch (message.type) {
		case "hello":
			return {
				here: message.here,
				events: message.events,
				reactions: new Map(
					message.reactions.map((r) => [reactionKey(r.note, r.reaction), r.count]),
				),
			};
		case "here":
			return { here: message.here };
		case "event": {
			const others = before.events.filter((e) => e.id !== message.event.id);
			return { events: [message.event, ...others].slice(0, MAX_EVENTS) };
		}
		case "reaction": {
			const key = reactionKey(message.note, message.reaction);
			return { reactions: new Map(before.reactions).set(key, message.count) };
		}
	}
}

function connect(): void {
	if (socket || document.visibilityState === "hidden") return;
	const url = new URL("/api/live", location.href);
	url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
	const ws = new WebSocket(url);
	socket = ws;
	ws.onmessage = (event) => {
		failures = 0;
		try {
			update(receive(JSON.parse(String(event.data)) as ServerMessage, state));
		} catch {
			// A message from a newer version of the site; the next page load catches up.
		}
	};
	ws.onclose = () => {
		if (socket !== ws) return;
		socket = null;
		update({ here: null });
		// Waits longer after each failure, so an outage or a spent allowance isn't hammered.
		failures++;
		clearTimeout(timer);
		timer = setTimeout(connect, Math.min(MAX_WAIT_MS, 2000 * 2 ** failures));
	};
}

function disconnect(): void {
	const ws = socket;
	socket = null;
	ws?.close(1000);
	update({ here: null });
}

function start(): void {
	if (started) return;
	started = true;
	// Someone who left the tab in the background isn't here any more.
	document.addEventListener("visibilitychange", () => {
		clearTimeout(timer);
		if (document.visibilityState === "hidden") timer = setTimeout(disconnect, HIDDEN_MS);
		else {
			failures = 0;
			connect();
		}
	});
	// After the page itself is done, so nothing the visitor came for waits for this.
	if (document.readyState === "complete") connect();
	else window.addEventListener("load", connect, { once: true });
}

function subscribe(listener: () => void): () => void {
	listeners.add(listener);
	start();
	return () => listeners.delete(listener);
}

/** The live state, over one connection for the whole page. */
export const useLive = (): LiveState =>
	useSyncExternalStore(
		subscribe,
		() => state,
		() => EMPTY,
	);

export function react(note: string, reaction: Reaction): void {
	const key = reactionKey(note, reaction);
	if (state.mine.has(key) || socket?.readyState !== WebSocket.OPEN) return;
	socket.send(JSON.stringify({ type: "react", note, reaction } satisfies ClientMessage));
	update({ mine: new Set([...state.mine, key]) });
}
