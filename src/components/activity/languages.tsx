import type { LanguageShare } from "@/lib/activity";
import { FORMAT, getMessages, type Locale } from "@/lib/i18n";

/** Languages by size of code: a bar each, with its name and share written out. */
export function Languages({ shares, locale }: { shares: LanguageShare[]; locale: Locale }) {
	const t = getMessages(locale).activity;
	const percent = new Intl.NumberFormat(FORMAT[locale], {
		style: "percent",
		maximumFractionDigits: 1,
	});
	const largest = Math.max(...shares.map((l) => l.share));
	return (
		<ul className="grid gap-3.5">
			{shares.map(({ name, share }) => (
				<li key={name ?? "other"}>
					<p className="flex justify-between gap-4 text-[15px]">
						<span>{name ?? t.other}</span>
						<span className="text-dim tabular-nums">{percent.format(share)}</span>
					</p>
					<div className="mt-1.5 h-2 rounded-full bg-fg/[0.07]" aria-hidden="true">
						<div
							className={`h-full min-w-2 rounded-full ${name ? "bg-lit" : "bg-line"}`}
							style={{ width: `${(share / largest) * 100}%` }}
						/>
					</div>
				</li>
			))}
		</ul>
	);
}
