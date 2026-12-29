import type { Metadata } from "next";
import { alternates, getMessages, type Locale, localePath } from "@/lib/i18n";
import { getProject } from "@/lib/projects";
import { SITE_URL } from "@/lib/site";

type Page = "activity" | "guestbook" | "contact" | "search";

/** A page's share image, rendered at build time by scripts/share-images.mjs. */
const shareImage = (locale: Locale, name: string, alt: string) => ({
	url: `/og/${locale}/${name}.jpg`,
	width: 1200,
	height: 630,
	alt,
});

// Next replaces a parent's Open Graph data whole, so every page gives all of it.
function describe(
	locale: Locale,
	path: string,
	image: string,
	{ title, description }: { title: string; description: string },
): Metadata {
	return {
		description,
		alternates: alternates(locale, path),
		openGraph: {
			siteName: "kthread.dev",
			type: "website",
			locale: locale === "es" ? "es_UY" : "en_US",
			title,
			description,
			url: localePath(locale, path),
			images: [shareImage(locale, image, title)],
		},
		twitter: { card: "summary_large_image" },
	};
}

/** What every page starts from; it also serves pages that say nothing themselves. */
export const rootMetadata = (locale: Locale): Metadata => ({
	metadataBase: new URL(SITE_URL),
	title: { default: "vx", template: "%s · vx" },
	description: getMessages(locale).home.description,
});

export function homeMetadata(locale: Locale): Metadata {
	const { line, description } = getMessages(locale).home;
	return describe(locale, "/", "home", { title: `vx. ${line}`, description });
}

export function pageMetadata(locale: Locale, page: Page): Metadata {
	const t = getMessages(locale)[page];
	return { title: t.title, ...describe(locale, `/${page}`, page, t) };
}

export function projectMetadata(locale: Locale, slug: string): Metadata {
	const project = getProject(slug);
	if (!project) return {};
	const { title } = project;
	const { description } = project.text[locale];
	return { title, ...describe(locale, `/work/${slug}`, `work/${slug}`, { title, description }) };
}
