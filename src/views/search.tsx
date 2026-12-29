import SearchPanel from "@/components/search/search-panel";
import { Shell } from "@/components/shell";
import { getMessages, type Locale } from "@/lib/i18n";

export function SearchPage({ locale }: { locale: Locale }) {
	const t = getMessages(locale).search;
	return (
		<Shell locale={locale} path="/search" title={t.title} lead={t.lead}>
			<div className="mt-10 max-w-[720px]">
				<SearchPanel locale={locale} />
			</div>
		</Shell>
	);
}
