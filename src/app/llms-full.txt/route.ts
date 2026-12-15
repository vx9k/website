import { getGithubData } from "@/lib/github/data";
import { getGuestbook } from "@/lib/guestbook-data";
import { llmsFull } from "@/lib/markdown";
import { getProjects } from "@/lib/projects";

export async function GET() {
	const [gh, guestbook] = await Promise.all([getGithubData(), getGuestbook()]);
	return new Response(llmsFull(getProjects(), gh, guestbook?.notes ?? []), {
		headers: { "content-type": "text/plain; charset=utf-8" },
	});
}
