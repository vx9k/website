import Link from "next/link";
import { relativeTime } from "@/lib/format";
import type { GithubData } from "@/lib/github/types";
import { getMessages, type Locale, localePath } from "@/lib/i18n";
import { type Project, repoOf } from "@/lib/projects";
import { Art } from "./art";
import { StarIcon } from "./icons";
import { ShareBar } from "./share-bar";

/** A project on the home page: its picture, what it is, and vx's part of it. One link. */
export function ProjectCard({
	project,
	github,
	locale,
	wide = false,
}: {
	project: Project;
	github: GithubData | null;
	locale: Locale;
	wide?: boolean;
}) {
	const t = getMessages(locale).project;
	const text = project.text[locale];
	const figures = github?.repos[repoOf(project)];
	const shared = figures && figures.commits < figures.totalCommits;
	return (
		<article className={wide ? "sm:col-span-2" : ""}>
			<Link
				href={localePath(locale, `/work/${project.slug}`)}
				className="h-plate group flex h-full flex-col overflow-hidden"
			>
				<Art
					slug={project.slug}
					alt={text.alt}
					sizes={
						wide
							? "(min-width: 1130px) 715px, 100vw"
							: "(min-width: 1130px) 353px, (min-width: 640px) 50vw, 100vw"
					}
					className={wide ? "aspect-video lg:aspect-auto lg:min-h-75 lg:grow" : "aspect-video"}
				/>
				<div className={`flex flex-col gap-3 p-5 ${wide ? "" : "grow"}`}>
					<h3 className="font-semibold text-[21px] leading-tight tracking-[-0.01em]">
						{project.title}
					</h3>
					<p className="line-clamp-3 text-pretty text-dim">{text.description}</p>
					{figures && github ? (
						<div className="mt-auto grid gap-2.5 pt-2 text-[14px]">
							{shared ? <ShareBar mine={figures.commits} all={figures.totalCommits} /> : null}
							<p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-dim">
								<span>
									{shared
										? t.mine(figures.commits, figures.totalCommits)
										: t.commits(figures.commits)}
								</span>
								{figures.stars > 0 ? (
									<span className="inline-flex items-center gap-1">
										<StarIcon />
										<span aria-hidden="true">{figures.stars}</span>
										<span className="sr-only">{t.stars(figures.stars)}</span>
									</span>
								) : null}
								<span>{relativeTime(figures.pushedAt, github.fetchedAt, locale)}</span>
							</p>
						</div>
					) : null}
				</div>
			</Link>
		</article>
	);
}
