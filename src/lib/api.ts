import type { GithubData, RepoFigures } from "./github/types";
import type { PublishedNote } from "./notes";
import type { Project } from "./projects";
import { GITHUB_PROFILE, SITE_URL } from "./site";

export type ApiProject = {
	slug: string;
	title: string;
	description: string;
	url: string;
	repo: string;
	markdown_url: string;
	figures: RepoFigures | null;
};

export type ApiGuestbook = {
	notes: { name: string; website: string | null; body: string; created_at: string }[];
};

export function projectJson(p: Project, gh: GithubData | null): ApiProject {
	const figures = gh?.repos[p.repo] ?? null;
	return {
		slug: p.slug,
		title: p.title,
		description: p.description,
		url: `${SITE_URL}/work/${p.slug}`,
		repo: figures?.url ?? `${GITHUB_PROFILE}/${p.repo}`,
		markdown_url: `${SITE_URL}/work/${p.slug}.md`,
		figures,
	};
}

/** Published notes only, field by field, so nothing about moderation can leak. */
export function guestbookJson(notes: PublishedNote[]): ApiGuestbook {
	return {
		notes: notes.map((n) => ({
			name: n.name,
			website: n.website,
			body: n.body,
			created_at: n.createdAt,
		})),
	};
}

/** Read-only, open to any origin, cacheable for five minutes. */
export function apiResponse(body: unknown, status = 200): Response {
	return Response.json(body, {
		status,
		headers: { "access-control-allow-origin": "*", "cache-control": "public, max-age=300" },
	});
}
