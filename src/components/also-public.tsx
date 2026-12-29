import { withoutEmoji } from "@/lib/format";
import type { GithubData } from "@/lib/github/types";
import { getMessages, type Locale } from "@/lib/i18n";
import { ALSO_PUBLIC, getProjects, ORG } from "@/lib/projects";
import { GITHUB_PROFILE } from "@/lib/site";
import { OutIcon } from "./icons";

const row =
	"flex min-h-12 items-center justify-between gap-3 rounded-item px-3 py-2 hover:bg-chosen hover:text-on-chosen";

/** vx's smaller repositories, and those at apex.sur that vx has commits in. */
export function AlsoPublic({ github, locale }: { github: GithubData | null; locale: Locale }) {
	const t = getMessages(locale);
	const shown = new Set(getProjects().flatMap((p) => (p.owner === ORG ? [p.repo] : [])));
	const org = (github?.org?.repos ?? []).filter((r) => !shown.has(r.name));
	return (
		<section
			aria-labelledby="also"
			className="h-plate flex flex-col p-5 sm:col-span-2 lg:col-span-2"
		>
			<h3 id="also" className="font-semibold text-[21px] leading-tight tracking-[-0.01em]">
				{t.home.also}
			</h3>
			<p className="mt-2 mb-3 text-dim">{t.home.alsoLead}</p>
			<ul className="-mx-3 grid content-start gap-x-2 md:grid-cols-2">
				{ALSO_PUBLIC.map((repo) => (
					<li key={repo}>
						<a href={`${GITHUB_PROFILE}/${repo}`} className={row}>
							{repo}
							<OutIcon />
						</a>
					</li>
				))}
				{org.map((repo) => (
					<li key={repo.name}>
						<a
							href={repo.url}
							className={row}
							title={repo.description ? withoutEmoji(repo.description) : undefined}
						>
							<span className="flex flex-wrap items-baseline gap-x-2.5">
								{repo.name}
								<span className="text-[13px] opacity-75">
									{t.project.mine(repo.commits, repo.totalCommits)}
								</span>
							</span>
							<OutIcon />
						</a>
					</li>
				))}
			</ul>
		</section>
	);
}
