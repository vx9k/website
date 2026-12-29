import type { MetadataRoute } from "next";
import { LOCALES, localePath } from "@/lib/i18n";
import { getProjects } from "@/lib/projects";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
	const paths = [
		"/",
		...getProjects().map((p) => `/work/${p.slug}`),
		"/activity",
		"/guestbook",
		"/contact",
		"/search",
	];
	return paths.flatMap((path) => {
		const languages = Object.fromEntries(
			LOCALES.map((l) => [l, `${SITE_URL}${localePath(l, path)}`]),
		);
		return LOCALES.map((l) => ({
			url: `${SITE_URL}${localePath(l, path)}`,
			alternates: { languages },
		}));
	});
}
