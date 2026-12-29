import Link from "next/link";
import type { TimelineEntry, TimelineMonth } from "@/lib/activity";
import { monthName } from "@/lib/format";
import { getMessages, type Locale, localePath } from "@/lib/i18n";
import { OutIcon } from "../icons";

function Entry({ entry, locale }: { entry: TimelineEntry; locale: Locale }) {
	const t = getMessages(locale).activity;
	const row =
		"flex min-h-14 items-center justify-between gap-4 px-5 py-3 text-[16px] hover:bg-chosen hover:text-on-chosen";
	if (entry.kind === "created") {
		return (
			<Link href={localePath(locale, `/work/${entry.project.slug}`)} className={row}>
				{t.created(entry.project.title)}
			</Link>
		);
	}
	return (
		<a href={entry.latest.url} className={row}>
			{t.released(entry.project.title, entry.count, entry.latest.tag)}
			<OutIcon />
		</a>
	);
}

/** Releases and new repositories, a plate for each month. */
export function Timeline({ months, locale }: { months: TimelineMonth[]; locale: Locale }) {
	return (
		<ol className="grid gap-8">
			{months.map(({ month, entries }) => (
				<li key={month} className="grid gap-3 md:grid-cols-[180px_1fr] md:gap-6">
					<h3 className="pt-1 font-semibold text-[17px] md:pt-4">{monthName(month, locale)}</h3>
					<ul className="h-plate divide-y divide-fg/8 overflow-hidden">
						{entries.map((entry) => (
							<li key={`${entry.kind} ${entry.project.slug}`}>
								<Entry entry={entry} locale={locale} />
							</li>
						))}
					</ul>
				</li>
			))}
		</ol>
	);
}
