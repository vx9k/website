import { activityJson, apiResponse } from "@/lib/api";
import { getGithubData } from "@/lib/github/data";
import { getProjects } from "@/lib/projects";

export async function GET() {
	return apiResponse(activityJson(getProjects(), await getGithubData()));
}
