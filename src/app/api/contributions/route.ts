import { apiResponse, contributionsJson } from "@/lib/api";
import { getGithubData } from "@/lib/github/data";

export async function GET() {
	return apiResponse(contributionsJson(await getGithubData()));
}
