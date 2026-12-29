import { getMessages, type Locale } from "@/lib/i18n";
import { SOURCE_URL } from "@/lib/site";
import { OutIcon } from "./icons";
import { Presence } from "./live/presence";
import { ThemeSelect } from "./theme";
import { ViewBeacon } from "./view-beacon";

/** The foot of every page: how many have come by, the source and the theme. */
export function Footer({ locale }: { locale: Locale }) {
	const t = getMessages(locale).footer;
	return (
		<footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 pt-10 pb-8 text-[14px] text-dim">
			<p className="flex min-h-6 flex-wrap gap-x-4 gap-y-1">
				<span data-testid="views">
					<ViewBeacon locale={locale} />
				</span>
				<span data-testid="here">
					<Presence locale={locale} />
				</span>
			</p>
			<div className="flex flex-wrap items-center gap-x-5 gap-y-3">
				<a href={SOURCE_URL} className="inline-flex min-h-6 items-center gap-1 hover:text-fg">
					{t.source}
					<OutIcon size={14} />
				</a>
				<ThemeSelect locale={locale} />
			</div>
		</footer>
	);
}
