import { describe, expect, it } from "vitest";
import { type LiveState, receive } from "@/lib/live/client";
import { type LiveEvent, parseClientMessage } from "@/lib/live/protocol";

const NOTE = "0b1c2d3e-0000-4000-8000-123456789abc";
const say = (message: unknown) => parseClientMessage(JSON.stringify(message));

describe("parseClientMessage", () => {
	it("reads a reaction and drops anything extra", () => {
		expect(say({ type: "react", note: NOTE, reaction: "heart", name: "x" })).toEqual({
			type: "react",
			note: NOTE,
			reaction: "heart",
		});
	});

	it.each([
		["another type", { type: "hello", note: NOTE, reaction: "heart" }],
		["a reaction that doesn't exist", { type: "react", note: NOTE, reaction: "skull" }],
		["a note that isn't an id", { type: "react", note: "1 OR 1=1", reaction: "heart" }],
		["nothing", null],
	])("refuses %s", (_label, message) => {
		expect(say(message)).toBeNull();
	});

	it("refuses what isn't JSON, isn't text or is too long", () => {
		expect(parseClientMessage("{")).toBeNull();
		expect(parseClientMessage(new ArrayBuffer(4))).toBeNull();
		const long = { type: "react", note: NOTE, reaction: "heart", x: "x".repeat(200) };
		expect(say(long)).toBeNull();
	});
});

describe("receive", () => {
	const event = (id: string): LiveEvent => ({
		id,
		at: "2026-12-15T06:00:00Z",
		repo: "vx9k/hemalith",
		url: "https://github.com/vx9k/hemalith",
		kind: "star",
	});
	const state: LiveState = {
		here: 2,
		events: [event("a")],
		reactions: new Map([[`${NOTE} heart`, 1]]),
		mine: new Set(),
	};

	it("puts a new event first, once, and keeps twenty", () => {
		const next = receive({ type: "event", event: event("b") }, state);
		expect(next.events?.map((e) => e.id)).toEqual(["b", "a"]);
		expect(receive({ type: "event", event: event("a") }, state).events).toHaveLength(1);
		const full = { ...state, events: Array.from({ length: 20 }, (_, i) => event(`${i}`)) };
		expect(receive({ type: "event", event: event("new") }, full).events).toHaveLength(20);
	});

	it("updates one reaction and leaves the others", () => {
		const message = { type: "reaction", note: NOTE, reaction: "bolt", count: 3 } as const;
		expect([...(receive(message, state).reactions ?? [])]).toEqual([
			[`${NOTE} heart`, 1],
			[`${NOTE} bolt`, 3],
		]);
	});

	it("starts from the counts it is given", () => {
		const reactions = [{ note: NOTE, reaction: "smile", count: 2 }] as const;
		const next = receive({ type: "hello", here: 1, events: [], reactions: [...reactions] }, state);
		expect([...(next.reactions ?? [])]).toEqual([[`${NOTE} smile`, 2]]);
	});

	it("takes the count of people as it comes", () => {
		expect(receive({ type: "here", here: 5 }, state)).toEqual({ here: 5 });
	});
});
