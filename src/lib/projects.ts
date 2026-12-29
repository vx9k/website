import { PROJECTS } from "@/generated/projects";
import type { Locale } from "./i18n/locales";

export type ProjectText = {
	description: string;
	/** What the project's picture shows. */
	alt: string;
	bodyMarkdown: string;
	bodyHtml: string;
};

export type Project = {
	slug: string;
	title: string;
	/** The GitHub account or organization the repo is in. */
	owner: string;
	repo: string;
	order: number;
	tags: string[];
	text: Record<Locale, ProjectText>;
};

/** vx's other public repos, shown only as a quiet line of links. */
export const ALSO_PUBLIC = ["nix", "dots", "nvim"] as const;

/** The GitHub organization whose repos vx has commits in are listed on the home page. */
export const ORG = "apexsur";
export const ORG_NAME = "apex.sur";

export const repoOf = (p: Pick<Project, "owner" | "repo">) => `${p.owner}/${p.repo}`;
export const sourceOf = (p: Pick<Project, "owner" | "repo">) => `https://github.com/${repoOf(p)}`;

/** A project's picture, by night or by day (rendered by art/). */
export const artOf = (slug: string, time: "night" | "day") => `/art/${slug}-${time}.webp`;

export function getProjects(): Project[] {
	return [...PROJECTS].sort((a, b) => a.order - b.order);
}

export function getProject(slug: string): Project | undefined {
	return PROJECTS.find((p) => p.slug === slug);
}
