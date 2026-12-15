import { apiResponse, projectJson } from "@/lib/api";
import { getGithubData } from "@/lib/github/data";
import { getProject } from "@/lib/projects";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
	const project = getProject((await params).slug);
	if (!project) return apiResponse({ error: "not_found" }, 404);
	return apiResponse(projectJson(project, await getGithubData()));
}
