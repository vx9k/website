import { apiResponse } from "../lib/api";
import { takeDaily } from "../lib/daily";
import { readGithubData } from "../lib/github/store";
import { readDelivery, verifySignature } from "../lib/github/webhook";
import { isLocale } from "../lib/i18n";
import { ASK_PER_DAY, CONTEXT, startAnswer } from "../lib/search/ask";
import { figuresPassage } from "../lib/search/passages";
import { findPassages, QUERY_MAX, toResult } from "../lib/search/search";
import { verifyTurnstile } from "../lib/turnstile";
import { liveOf } from "./live-binding";

// These routes run in the Worker itself rather than in Next: a socket can't pass through
// Next, and the others stay far inside the free plan's 10 ms of CPU this way.

const problem = (error: string, status: number) =>
	Response.json({ error }, { status, headers: { "cache-control": "no-store" } });

/** The live socket. Only the site's own pages may open it. */
export function live(request: Request, env: CloudflareEnv): Response | Promise<Response> {
	const origin = request.headers.get("origin");
	if (!origin || !URL.canParse(origin) || new URL(origin).host !== new URL(request.url).host)
		return problem("forbidden", 403);
	const object = liveOf(env);
	return object ? object.fetch(request) : problem("unavailable", 503);
}

/** GitHub's webhook: checks the signature, then hands the event to the Live object. */
export async function githubWebhook(request: Request, env: CloudflareEnv): Promise<Response> {
	if (request.method !== "POST") return problem("method_not_allowed", 405);
	const body = await request.arrayBuffer();
	const signature = request.headers.get("x-hub-signature-256");
	if (!(await verifySignature(env.GITHUB_WEBHOOK_SECRET, body, signature)))
		return problem("bad_signature", 401);
	const delivery = readDelivery(
		request.headers.get("x-github-event"),
		request.headers.get("x-github-delivery") ?? crypto.randomUUID(),
		JSON.parse(new TextDecoder().decode(body)),
		new Date(),
	);
	if (delivery.refresh) await liveOf(env)?.report(delivery.event);
	return new Response(null, { status: 204 });
}

/**
 * `?q=` searches by words, cheap enough for every keystroke; `&meaning=1` also searches by
 * meaning. `&lang=es` searches the Spanish text.
 */
export async function search(request: Request, env: CloudflareEnv): Promise<Response> {
	const params = new URL(request.url).searchParams;
	const query = (params.get("q") ?? "").trim();
	if (!query || query.length > QUERY_MAX) return apiResponse({ error: "bad_query" }, 400);
	const lang = params.get("lang") ?? "en";
	if (!isLocale(lang)) return apiResponse({ error: "bad_lang" }, 400);
	const deps = params.get("meaning") === "1" ? { ai: env.AI, index: env.VECTORIZE } : undefined;
	const passages = await findPassages(query, lang, deps);
	return apiResponse({ query, results: passages.map((p) => toResult(p, query)) });
}

const encoder = new TextEncoder();

/** Answers a question from the site's text, as an event stream: the sources, then the model. */
export async function ask(
	request: Request,
	env: CloudflareEnv,
	ctx: ExecutionContext,
): Promise<Response> {
	if (request.method !== "POST") return problem("method_not_allowed", 405);
	const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
	const question = typeof body?.question === "string" ? body.question.trim() : "";
	if (!question || question.length > QUERY_MAX) return problem("question", 400);
	const locale = isLocale(body?.lang) ? body.lang : "en";
	const token = typeof body?.token === "string" ? body.token : "";
	if (!(await verifyTurnstile(env.TURNSTILE_SECRET, token))) return problem("human", 403);

	try {
		if (!(await takeDaily(env.DB, "ask", ASK_PER_DAY, new Date()))) return problem("full", 429);
		const [found, gh] = await Promise.all([
			findPassages(question, locale, { ai: env.AI, index: env.VECTORIZE }),
			readGithubData(env.GITHUB),
		]);
		const passages = found.slice(0, CONTEXT - 1);
		if (gh) passages.push(figuresPassage(gh, locale));
		const answer = await startAnswer(env.AI, question, passages, locale);
		const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
		const sources = passages.map((p) => toResult(p, question));
		const writer = writable.getWriter();
		const sent = writer
			.write(encoder.encode(`data: ${JSON.stringify({ sources })}\n\n`))
			.then(() => writer.releaseLock())
			.then(() => answer.pipeTo(writable));
		// The visitor may leave in the middle of an answer; that isn't an error.
		ctx.waitUntil(sent.catch(() => {}));
		return new Response(readable, {
			headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" },
		});
	} catch (error) {
		console.error("Couldn't answer a question", error);
		return problem("failed", 503);
	}
}
