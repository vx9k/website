import { llmsTxt } from "@/lib/markdown";
import { getProjects } from "@/lib/projects";

export const dynamic = "force-static";

export function GET() {
	return new Response(llmsTxt(getProjects()), {
		headers: { "content-type": "text/plain; charset=utf-8" },
	});
}
