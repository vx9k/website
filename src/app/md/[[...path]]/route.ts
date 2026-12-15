import { getGithubData } from "@/lib/github/data";
import { getGuestbook } from "@/lib/guestbook-data";
import { guestbookMarkdown, homeMarkdown, projectMarkdown } from "@/lib/markdown";
import { getProject, getProjects } from "@/lib/projects";

// The Markdown twins of the pages. The Worker sends `.md` paths and requests that
// prefer text/markdown here; it refuses /md itself, so this is never addressed directly.
async function render(path: string[]): Promise<string | null> {
	if (path.length === 0) return homeMarkdown(getProjects(), await getGithubData());
	if (path.length === 1 && path[0] === "guestbook") {
		return guestbookMarkdown((await getGuestbook())?.notes ?? []);
	}
	const project = path.length === 2 && path[0] === "work" ? getProject(path[1] ?? "") : undefined;
	return project ? projectMarkdown(project, await getGithubData()) : null;
}

export async function GET(_request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
	const markdown = await render((await params).path ?? []);
	if (markdown === null) {
		return new Response("Not found\n", {
			status: 404,
			headers: { "content-type": "text/plain; charset=utf-8" },
		});
	}
	return new Response(markdown, { headers: { "content-type": "text/markdown; charset=utf-8" } });
}
