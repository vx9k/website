import { getGithubData } from "@/lib/github/data";
import { getGuestbook } from "@/lib/guestbook-data";
import { isLocale, type Locale } from "@/lib/i18n";
import {
	activityMarkdown,
	contactMarkdown,
	guestbookMarkdown,
	homeMarkdown,
	projectMarkdown,
	searchMarkdown,
} from "@/lib/markdown";
import { getProject, getProjects } from "@/lib/projects";

// The Markdown twins of the pages, at /md/{language}/{page}. The Worker sends `.md` paths
// and requests that prefer text/markdown here; it refuses /md itself, so this is never
// addressed directly.
async function render(locale: Locale, path: string): Promise<string | null> {
	switch (path) {
		case "":
			return homeMarkdown(getProjects(), await getGithubData(), locale);
		case "activity":
			return activityMarkdown(getProjects(), await getGithubData(), locale);
		case "guestbook":
			return guestbookMarkdown((await getGuestbook())?.notes ?? [], locale);
		case "contact":
			return contactMarkdown(locale);
		case "search":
			return searchMarkdown(locale);
	}
	const project = path.startsWith("work/") ? getProject(path.slice(5)) : undefined;
	return project ? projectMarkdown(project, await getGithubData(), locale) : null;
}

export async function GET(_request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
	const [locale, ...path] = (await params).path ?? [];
	const markdown = isLocale(locale) ? await render(locale, path.join("/")) : null;
	if (markdown === null) {
		return new Response("Not found\n", {
			status: 404,
			headers: { "content-type": "text/plain; charset=utf-8" },
		});
	}
	return new Response(markdown, { headers: { "content-type": "text/markdown; charset=utf-8" } });
}
