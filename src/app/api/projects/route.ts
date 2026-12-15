import { apiResponse, projectJson } from "@/lib/api";
import { getGithubData } from "@/lib/github/data";
import { getProjects } from "@/lib/projects";

export async function GET() {
	const gh = await getGithubData();
	return apiResponse(getProjects().map((p) => projectJson(p, gh)));
}
