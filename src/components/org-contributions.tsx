import { commitShare, withoutEmoji } from "@/lib/format";
import type { OrgContributions as Org } from "@/lib/github/types";

const link = "underline decoration-line-strong underline-offset-4 hover:decoration-fg";

/** The organization's repos with commits by vx: a hairline list, most commits first. */
export function OrgContributions({ org }: { org: Org }) {
	if (org.repos.length === 0) return null;
	return (
		<section aria-labelledby="org" className="mt-14">
			<h2
				id="org"
				className="mb-3 font-medium text-[0.6875rem] text-muted uppercase leading-[1.4] tracking-[0.08em]"
			>
				<a href={org.url} className={`inline-flex min-h-6 items-center hover:text-fg`}>
					{org.name}
					<span aria-hidden="true">&nbsp;↗</span>
				</a>
			</h2>
			<ul>
				{org.repos.map((repo) => (
					<li key={repo.name} className="border-line border-t py-3">
						<div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
							<h3 className="text-sm">
								<a href={repo.url} className={`inline-flex min-h-6 items-center ${link}`}>
									{repo.name}
									<span aria-hidden="true">&nbsp;↗</span>
								</a>
							</h3>
							<p className="text-muted text-xs">
								<span aria-hidden="true">★ </span>
								{repo.stars}
								<span className="sr-only"> {repo.stars === 1 ? "star" : "stars"}</span>
								{repo.language ? <> · {repo.language}</> : null} ·{" "}
								{commitShare(repo.commits, repo.totalCommits)} by me
							</p>
						</div>
						{repo.description ? (
							<p className="mt-1 text-muted text-sm leading-[1.6]">
								{withoutEmoji(repo.description)}
							</p>
						) : null}
					</li>
				))}
			</ul>
		</section>
	);
}
