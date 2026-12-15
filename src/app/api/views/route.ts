import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isBot } from "@/lib/bots";
import { parseViewPath, recordView, totalViews } from "@/lib/views";

const noStore = { "cache-control": "no-store" };

/** Counts one view of a page. Bots aren't counted; a database error never reaches the page. */
export async function POST(request: Request): Promise<Response> {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return new Response("Bad request", { status: 400 });
	}
	const path = parseViewPath(body);
	if (!path) return new Response("Bad request", { status: 400 });
	if (isBot(request.headers.get("user-agent"))) return new Response(null, { status: 204 });

	const { env } = getCloudflareContext();
	const day = new Date().toISOString().slice(0, 10);
	try {
		await recordView(env.DB, path, day);
	} catch (error) {
		// Over D1's free daily writes, or briefly unavailable: the counter pauses, nothing breaks.
		console.error("Couldn't record a view", error);
	}
	return new Response(null, { status: 204, headers: noStore });
}

/** The site's total views, for the footer. */
export async function GET(): Promise<Response> {
	const { env } = getCloudflareContext();
	try {
		return Response.json({ total: await totalViews(env.DB) }, { headers: noStore });
	} catch (error) {
		console.error("Couldn't read the view total", error);
		return Response.json({ error: "unavailable" }, { status: 503, headers: noStore });
	}
}
