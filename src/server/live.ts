import { DurableObject } from "cloudflare:workers";
import {
	type LiveEvent,
	parseClientMessage,
	type Reaction,
	type ReactionCounts,
	type ServerMessage,
} from "../lib/live/protocol";
import { isPublished } from "../lib/notes";
import { refreshGithub } from "./refresh";

const EVENTS_KEPT = 20;
// One page may react to every note on the page, once each way, and no more.
const REACTIONS_PER_PAGE = 60;
// A refresh stores up to about 25 pages again and KV allows 1,000 writes a day, so
// however many pushes arrive, the pages follow at most once an hour.
const REFRESH_EVERY_MS = 60 * 60 * 1000;
// Pushes come in bursts; waiting a minute lets one refresh cover them.
const SETTLE_MS = 60 * 1000;

/**
 * The one object behind the site's live parts: it holds a hibernating socket for every
 * open page, counts reactions, shows what reaches GitHub at once, and refreshes the
 * stored figures soon after. It knows nothing about who is connected.
 */
export class Live extends DurableObject<CloudflareEnv> {
	constructor(ctx: DurableObjectState, env: CloudflareEnv) {
		super(ctx, env);
		ctx.storage.sql.exec(`
			CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, at TEXT NOT NULL, event TEXT NOT NULL);
			CREATE TABLE IF NOT EXISTS reactions (
				note TEXT NOT NULL, reaction TEXT NOT NULL, count INTEGER NOT NULL,
				PRIMARY KEY (note, reaction)
			) WITHOUT ROWID;
		`);
	}

	/** Opens a page's socket and tells everyone that one more is here. */
	override async fetch(request: Request): Promise<Response> {
		if (request.headers.get("upgrade")?.toLowerCase() !== "websocket")
			return new Response("This is a WebSocket\n", {
				status: 426,
				headers: { upgrade: "websocket" },
			});
		const { 0: client, 1: server } = new WebSocketPair();
		this.ctx.acceptWebSocket(server);
		server.serializeAttachment([]);
		const here = this.open().length;
		this.send(server, {
			type: "hello",
			here,
			events: this.events(),
			reactions: this.reactions(),
		});
		this.broadcast({ type: "here", here }, server);
		return new Response(null, { status: 101, webSocket: client });
	}

	override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
		const message = parseClientMessage(raw);
		if (!message) return ws.close(1008, "Unknown message");
		const { note, reaction } = message;
		// The reactions this page has sent, kept with its socket so that it survives hibernation.
		const sent = (ws.deserializeAttachment() ?? []) as string[];
		const key = `${note} ${reaction}`;
		if (sent.includes(key) || sent.length >= REACTIONS_PER_PAGE) return;
		ws.serializeAttachment([...sent, key]);
		if (!(await isPublished(this.env.DB, note))) return;
		const { count } = this.ctx.storage.sql
			.exec<{ count: number }>(
				`INSERT INTO reactions (note, reaction, count) VALUES (?, ?, 1)
				 ON CONFLICT (note, reaction) DO UPDATE SET count = count + 1 RETURNING count`,
				note,
				reaction,
			)
			.one();
		this.broadcast({ type: "reaction", note, reaction, count });
	}

	override async webSocketClose(ws: WebSocket): Promise<void> {
		this.broadcast({ type: "here", here: this.open(ws).length }, ws);
	}

	override async webSocketError(ws: WebSocket): Promise<void> {
		await this.webSocketClose(ws);
	}

	/** Something happened on GitHub: show it now, and refresh the figures soon. */
	async report(event: LiveEvent | null): Promise<void> {
		if (event) {
			// GitHub can deliver the same thing twice; its id makes the second one a no-op.
			this.ctx.storage.sql.exec(
				"INSERT OR IGNORE INTO events (id, at, event) VALUES (?, ?, ?)",
				event.id,
				event.at,
				JSON.stringify(event),
			);
			this.ctx.storage.sql.exec(
				"DELETE FROM events WHERE id NOT IN (SELECT id FROM events ORDER BY at DESC LIMIT ?)",
				EVENTS_KEPT,
			);
			this.broadcast({ type: "event", event });
		}
		if ((await this.ctx.storage.getAlarm()) !== null) return;
		const last = (await this.ctx.storage.get<number>("refreshed")) ?? 0;
		await this.ctx.storage.setAlarm(Math.max(Date.now() + SETTLE_MS, last + REFRESH_EVERY_MS));
	}

	/** A failed refresh throws, and the alarm tries again by itself, waiting longer each time. */
	override async alarm(): Promise<void> {
		// A preview or a local run has no token, and trying again wouldn't change that.
		if (!this.env.GITHUB_TOKEN) return;
		if ((await refreshGithub(this.env, this.ctx)) === "kept")
			throw new Error("GitHub's figures couldn't be refreshed");
		await this.ctx.storage.put("refreshed", Date.now());
	}

	/** Drops a deleted note's reactions. */
	async forget(note: string): Promise<void> {
		this.ctx.storage.sql.exec("DELETE FROM reactions WHERE note = ?", note);
	}

	private open(except?: WebSocket): WebSocket[] {
		return this.ctx
			.getWebSockets()
			.filter((ws) => ws !== except && ws.readyState === WebSocket.OPEN);
	}

	private events(): LiveEvent[] {
		return this.ctx.storage.sql
			.exec<{ event: string }>("SELECT event FROM events ORDER BY at DESC")
			.toArray()
			.map((row) => JSON.parse(row.event) as LiveEvent);
	}

	private reactions(): Record<string, ReactionCounts> {
		const all: Record<string, ReactionCounts> = {};
		const rows = this.ctx.storage.sql.exec<{ note: string; reaction: Reaction; count: number }>(
			"SELECT note, reaction, count FROM reactions",
		);
		for (const { note, reaction, count } of rows) all[note] = { ...all[note], [reaction]: count };
		return all;
	}

	private send(ws: WebSocket, message: ServerMessage): void {
		try {
			ws.send(JSON.stringify(message));
		} catch {
			// It closed in the meantime; its close handler updates the count.
		}
	}

	private broadcast(message: ServerMessage, except?: WebSocket): void {
		for (const ws of this.open(except)) this.send(ws, message);
	}
}
