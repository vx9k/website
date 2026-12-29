import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { Footer } from "./footer";
import { Nav, type Section } from "./nav";

export const WRAP = "mx-auto w-[min(1080px,100%-32px)] sm:w-[min(1080px,100%-48px)]";
export const TITLE = "font-bold text-[clamp(36px,6vw,56px)] leading-[1.05] tracking-[-0.03em]";
export const HEADING = "font-bold text-[clamp(26px,3.6vw,34px)] leading-[1.1] tracking-[-0.025em]";

/** Every page but the home page: the bar, a title with a line under it, and the foot. */
export function Shell({
	locale,
	path,
	current,
	title,
	lead,
	children,
}: {
	locale: Locale;
	path: string;
	current?: Section;
	title: string;
	lead?: string;
	children: ReactNode;
}) {
	return (
		<div className={`${WRAP} flex min-h-dvh flex-col pt-4 sm:pt-6`}>
			<Nav locale={locale} path={path} current={current} />
			<main id="main" className="grow pt-14 pb-10 sm:pt-20">
				<h1 className={TITLE}>{title}</h1>
				{lead ? (
					<p className="mt-4 max-w-[36em] text-pretty text-[17px] text-dim sm:text-[18px]">
						{lead}
					</p>
				) : null}
				{children}
			</main>
			<Footer locale={locale} />
		</div>
	);
}
