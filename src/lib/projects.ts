import { PROJECTS } from "@/generated/projects";

export type Image = { src: string; alt: string };

export type Project = {
	slug: string;
	title: string;
	/** The repository's name under github.com/vx9k. */
	repo: string;
	order: number;
	/** The repository's GitHub description, word for word. */
	description: string;
	tags: string[];
	banner: Image;
	screenshots: Image[];
	bodyMarkdown: string;
	bodyHtml: string;
};

/** vx's other public repos, shown only as a quiet line of links. */
export const ALSO_PUBLIC = ["nix", "dots", "nvim"] as const;

/** The GitHub organization whose repos vx has commits in are listed on the home page. */
export const ORG = "poopware-laboratories";

export function getProjects(): Project[] {
	return [...PROJECTS].sort((a, b) => a.order - b.order);
}

export function getProject(slug: string): Project | undefined {
	return PROJECTS.find((p) => p.slug === slug);
}
