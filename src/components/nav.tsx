import Link from "next/link";
import { getMessages, type Locale, localePath } from "@/lib/i18n";
import { MobileMenu } from "./mobile-menu";
import { SearchButton } from "./search/search-button";
import { ThemeButton } from "./theme";

export type Section = "work" | "activity" | "guestbook" | "contact";

const SECTIONS: { id: Section; path: string }[] = [
	{ id: "work", path: "/#work" },
	{ id: "activity", path: "/activity" },
	{ id: "guestbook", path: "/guestbook" },
	{ id: "contact", path: "/contact" },
];

const round =
	"grid size-10 place-items-center rounded-full text-fg hover:bg-chosen hover:text-on-chosen";

/**
 * The bar at the top of every page. It lies on glass over the home page's picture and on
 * a plate everywhere else. `path` is the page's English path, for the link to its other
 * language, which loads a new document because `<html lang>` changes.
 */
export function Nav({
	locale,
	path,
	current,
	glass = false,
}: {
	locale: Locale;
	path: string;
	current?: Section;
	glass?: boolean;
}) {
	const t = getMessages(locale);
	const other: Locale = locale === "en" ? "es" : "en";
	const links = SECTIONS.map(({ id, path }) => ({
		href: localePath(locale, path),
		label: t.nav[id],
		current: current === id,
	}));
	const language = { href: localePath(other, path), label: getMessages(other).language, other };
	return (
		<header
			className={`flex items-center justify-between gap-2 rounded-full p-1.5 text-[15px] ${glass ? "h-glass !rounded-full" : "h-plate !rounded-full"}`}
		>
			<Link
				href={localePath(locale, "/")}
				aria-label={t.nav.home}
				className="inline-flex min-h-10 items-center rounded-full px-4 font-semibold text-[17px] tracking-[-0.01em] hover:bg-chosen hover:text-on-chosen"
			>
				vx
			</Link>
			<nav aria-label={t.nav.label} className="mr-auto hidden md:block">
				<ul className="flex gap-1">
					{links.map((link) => (
						<li key={link.href}>
							<Link
								href={link.href}
								aria-current={link.current ? "page" : undefined}
								className="inline-flex min-h-10 items-center rounded-full px-3.5 hover:bg-chosen hover:text-on-chosen aria-[current=page]:bg-chosen aria-[current=page]:text-on-chosen"
							>
								{link.label}
							</Link>
						</li>
					))}
				</ul>
			</nav>
			<div className="flex items-center gap-1">
				<SearchButton locale={locale} className={round} />
				<ThemeButton locale={locale} className={round} />
				<a
					href={language.href}
					hrefLang={other}
					lang={other}
					className="hidden min-h-10 items-center rounded-full px-3.5 hover:bg-chosen hover:text-on-chosen md:inline-flex"
				>
					{language.label}
				</a>
				<MobileMenu
					locale={locale}
					links={links}
					language={language}
					className={`${round} md:hidden`}
				/>
			</div>
		</header>
	);
}
