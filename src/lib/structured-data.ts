import type { RepoFigures } from "./github/types";
import type { Project } from "./projects";
import { GITHUB_PROFILE, SITE_URL } from "./site";

export const person = { "@type": "Person", name: "vx", url: SITE_URL, sameAs: [GITHUB_PROFILE] };

export function homeStructuredData() {
	return {
		"@context": "https://schema.org",
		"@graph": [
			{ ...person, "@id": `${SITE_URL}/#person` },
			{ "@type": "WebSite", name: "vx", url: SITE_URL, author: { "@id": `${SITE_URL}/#person` } },
		],
	};
}

export function projectStructuredData(project: Project, figures?: RepoFigures) {
	return {
		"@context": "https://schema.org",
		"@type": "SoftwareSourceCode",
		name: project.title,
		description: project.description,
		url: `${SITE_URL}/work/${project.slug}`,
		codeRepository: figures?.url ?? `${GITHUB_PROFILE}/${project.repo}`,
		...(figures?.language ? { programmingLanguage: figures.language } : {}),
		author: person,
	};
}
