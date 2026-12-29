import type { RepoFigures } from "./github/types";
import { getMessages, type Locale, localePath } from "./i18n";
import { ORG, ORG_NAME, type Project, sourceOf } from "./projects";
import { GITHUB_PROFILE, SITE_URL } from "./site";

export const person = { "@type": "Person", name: "vx", url: SITE_URL, sameAs: [GITHUB_PROFILE] };

const organization = {
	"@type": "Organization",
	name: ORG_NAME,
	url: `https://github.com/${ORG}`,
};

export function homeStructuredData(locale: Locale) {
	const url = `${SITE_URL}${localePath(locale, "/")}`;
	return {
		"@context": "https://schema.org",
		"@graph": [
			{
				...person,
				"@id": `${SITE_URL}/#person`,
				description: getMessages(locale).home.description,
				affiliation: organization,
			},
			{
				"@type": "WebSite",
				name: "vx",
				url,
				inLanguage: locale,
				author: { "@id": `${SITE_URL}/#person` },
			},
		],
	};
}

export function projectStructuredData(
	project: Project,
	figures: RepoFigures | undefined,
	locale: Locale,
) {
	return {
		"@context": "https://schema.org",
		"@type": "SoftwareSourceCode",
		name: project.title,
		description: project.text[locale].description,
		url: `${SITE_URL}${localePath(locale, `/work/${project.slug}`)}`,
		inLanguage: locale,
		codeRepository: figures?.url ?? sourceOf(project),
		...(figures?.language ? { programmingLanguage: figures.language } : {}),
		// At apex.sur others wrote part of it, so vx is a contributor there.
		...(project.owner === ORG
			? { creator: organization, contributor: person }
			: { author: person }),
	};
}
