"use client";

import Link from "next/link";
import { useRef } from "react";
import { getMessages, type Locale } from "@/lib/i18n";
import { MenuIcon } from "./icons";

const item =
	"flex min-h-12 items-center rounded-item px-4 text-[17px] hover:bg-chosen hover:text-on-chosen aria-[current=page]:bg-chosen aria-[current=page]:text-on-chosen";

/** The sections behind a button on narrow screens, in a native popover. */
export function MobileMenu({
	locale,
	links,
	language,
	className,
}: {
	locale: Locale;
	links: { href: string; label: string; current: boolean }[];
	language: { href: string; label: string; other: Locale };
	className: string;
}) {
	const t = getMessages(locale).nav;
	const menu = useRef<HTMLElement>(null);
	return (
		<>
			<button type="button" popoverTarget="menu" className={className}>
				<MenuIcon />
				<span className="sr-only">{t.menu}</span>
			</button>
			<nav
				id="menu"
				ref={menu}
				popover="auto"
				aria-label={t.menu}
				className="h-plate fixed inset-auto top-20 right-4 left-auto m-0 min-w-56 !rounded-menu !bg-high p-1.5 shadow-[0_12px_32px_rgb(0_0_0/var(--shadow))] md:hidden"
			>
				<ul>
					{links.map((link) => (
						<li key={link.href}>
							<Link
								href={link.href}
								aria-current={link.current ? "page" : undefined}
								onClick={() => menu.current?.hidePopover()}
								className={item}
							>
								{link.label}
							</Link>
						</li>
					))}
					<li className="mt-1.5 border-fg/10 border-t pt-1.5">
						<a
							href={language.href}
							hrefLang={language.other}
							lang={language.other}
							className={item}
						>
							{language.label}
						</a>
					</li>
				</ul>
			</nav>
		</>
	);
}
