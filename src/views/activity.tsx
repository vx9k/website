import { Calendar } from "@/components/activity/calendar";
import { Languages } from "@/components/activity/languages";
import { Timeline } from "@/components/activity/timeline";
import { Feed } from "@/components/live/feed";
import { HEADING, Shell } from "@/components/shell";
import { languageShares, monthTotals, timeline, totals } from "@/lib/activity";
import { monthName } from "@/lib/format";
import { getGithubData } from "@/lib/github/data";
import { FORMAT, getMessages, type Locale } from "@/lib/i18n";
import { getProjects } from "@/lib/projects";

export async function ActivityPage({ locale }: { locale: Locale }) {
	const t = getMessages(locale).activity;
	const github = await getGithubData();
	const projects = getProjects();
	const number = (n: number) => n.toLocaleString(FORMAT[locale]);
	const sums = github ? totals(projects, github) : null;
	return (
		<Shell locale={locale} path="/activity" current="activity" title={t.title} lead={t.lead}>
			{github && sums ? (
				<div className="mt-12 grid gap-2.5">
					<dl className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
						{[
							[t.contributionsThisYear, sums.thisYear],
							[t.commits, sums.commits],
							[t.releases, sums.releases],
							[t.activeDays, sums.activeDays],
						].map(([label, value]) => (
							<div key={label} className="h-plate flex flex-col-reverse justify-end gap-1 p-5">
								<dt className="text-[14px] text-dim">{label}</dt>
								<dd className="font-bold text-[clamp(28px,4vw,40px)] leading-none tracking-[-0.03em]">
									{number(Number(value))}
								</dd>
							</div>
						))}
					</dl>
					<section aria-labelledby="contributions" className="h-plate p-5 sm:p-7">
						<h2 id="contributions" className="mb-6 font-semibold text-[21px]">
							{t.contributions}
						</h2>
						<Calendar calendar={github.calendar} locale={locale} />
						<details className="mt-4 text-[15px]">
							<summary className="min-h-6 w-fit cursor-pointer text-dim hover:text-fg">
								{t.byMonth}
							</summary>
							<table className="mt-3 w-full max-w-sm">
								<thead className="sr-only">
									<tr>
										<th>{t.month}</th>
										<th>{t.contributions}</th>
									</tr>
								</thead>
								<tbody>
									{monthTotals(github.calendar).map(({ month, count }) => (
										<tr key={month} className="border-fg/8 border-b">
											<th scope="row" className="py-2 text-left font-normal">
												{monthName(month, locale)}
											</th>
											<td className="text-right tabular-nums">{number(count)}</td>
										</tr>
									))}
								</tbody>
							</table>
						</details>
					</section>
					<div className="grid gap-2.5 md:grid-cols-2">
						<section aria-labelledby="languages" className="h-plate p-5 sm:p-7">
							<h2 id="languages" className="font-semibold text-[21px]">
								{t.languages}
							</h2>
							<p className="mt-1.5 mb-6 text-dim">{t.languagesLead}</p>
							<Languages shares={languageShares(projects, github)} locale={locale} />
						</section>
						<section aria-labelledby="live" className="h-plate p-5 sm:p-7">
							<h2 id="live" className="mb-4 font-semibold text-[21px]">
								{t.live}
							</h2>
							<Feed locale={locale} />
						</section>
					</div>
					<section aria-labelledby="timeline" className="mt-16">
						<h2 id="timeline" className={`mb-8 ${HEADING}`}>
							{t.timeline}
						</h2>
						<Timeline months={timeline(projects, github)} locale={locale} />
					</section>
				</div>
			) : (
				<p className="mt-10 text-dim">{t.empty}</p>
			)}
		</Shell>
	);
}
