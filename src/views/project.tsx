import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Art } from "@/components/art";
import { Footer } from "@/components/footer";
import { OutIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { Nav } from "@/components/nav";
import { ShareBar } from "@/components/share-bar";
import { TITLE, WRAP } from "@/components/shell";
import { relativeTime } from "@/lib/format";
import { getGithubData } from "@/lib/github/data";
import { getMessages, type Locale, localePath } from "@/lib/i18n";
import { getProject, getProjects, ORG, ORG_NAME, repoOf, sourceOf } from "@/lib/projects";
import { projectStructuredData } from "@/lib/structured-data";

function Fact({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex items-baseline justify-between gap-4 py-3">
			<dt className="text-dim">{label}</dt>
			<dd className="text-right">{children}</dd>
		</div>
	);
}

export async function ProjectPage({ locale, slug }: { locale: Locale; slug: string }) {
	const project = getProject(slug);
	if (!project) notFound();
	const t = getMessages(locale).project;
	const text = project.text[locale];
	const github = await getGithubData();
	const figures = github?.repos[repoOf(project)];
	const shared = figures && figures.commits < figures.totalCommits;
	const release = figures?.latestRelease;

	const all = getProjects();
	const index = all.indexOf(all.find((p) => p.slug === slug) ?? project);
	const around = [
		{ label: t.previous, project: all.at(index - 1) },
		{ label: t.next, project: all[(index + 1) % all.length] },
	];

	return (
		<div className={`${WRAP} pt-4 sm:pt-6`}>
			<Nav locale={locale} path={`/work/${slug}`} current="work" />
			<main id="main" className="pt-2.5 pb-10">
				<div className="h-plate overflow-hidden">
					<Art
						slug={slug}
						alt={text.alt}
						sizes="(min-width: 1130px) 1080px, 100vw"
						className="aspect-video lg:aspect-[21/10]"
					/>
				</div>
				<div className="mt-10 grid items-start gap-x-14 gap-y-10 lg:grid-cols-[1fr_320px]">
					<div>
						<h1 className={TITLE}>{project.title}</h1>
						<ul aria-label={t.tags} className="mt-4 flex flex-wrap gap-2 text-[14px] text-dim">
							{project.tags.map((tag) => (
								<li key={tag} className="rounded-full bg-fg/[0.07] px-3 py-1">
									{tag}
								</li>
							))}
						</ul>
						<p className="mt-6 max-w-[34em] text-pretty text-[clamp(19px,2.3vw,23px)] leading-snug tracking-[-0.01em]">
							{text.description}
						</p>
						<div
							className="prose mt-8"
							// Built at build time from content/projects by marked; never visitor input.
							// biome-ignore lint/security/noDangerouslySetInnerHtml: trusted, repo-authored Markdown.
							dangerouslySetInnerHTML={{ __html: text.bodyHtml }}
						/>
					</div>
					<aside aria-label={t.facts} className="h-plate p-5 lg:sticky lg:top-6">
						{figures && github ? (
							<>
								<p className="mb-3 font-semibold text-[17px]">
									{shared
										? t.share(figures.commits, figures.totalCommits)
										: t.commits(figures.commits)}
								</p>
								{shared ? <ShareBar mine={figures.commits} all={figures.totalCommits} /> : null}
								<dl className="mt-3 divide-y divide-fg/8 text-[15px]">
									{project.owner === ORG ? (
										<Fact label={t.at}>
											<a href={`https://github.com/${ORG}`}>{ORG_NAME}</a>
										</Fact>
									) : null}
									<Fact label={t.label.stars}>{figures.stars}</Fact>
									<Fact label={t.label.pushed}>
										{relativeTime(figures.pushedAt, github.fetchedAt, locale)}
									</Fact>
									{release ? (
										<Fact label={t.label.release}>
											<a href={release.url}>{release.tag}</a>
										</Fact>
									) : null}
									<Fact label={t.languages}>
										{figures.languages
											.slice(0, 3)
											.map((l) => l.name)
											.join(", ")}
									</Fact>
								</dl>
							</>
						) : null}
						<a
							href={figures?.url ?? sourceOf(project)}
							className={`h-button h-lit !flex ${figures ? "mt-4" : ""}`}
						>
							{t.source}
							<OutIcon />
						</a>
					</aside>
				</div>
				<nav aria-label={t.more} className="mt-20 grid gap-2.5 sm:grid-cols-2">
					{around.map(({ label, project: other }) =>
						other ? (
							<Link
								key={label}
								href={localePath(locale, `/work/${other.slug}`)}
								className="h-plate flex items-center gap-5 overflow-hidden pr-5"
							>
								<Art
									slug={other.slug}
									alt=""
									sizes="180px"
									className="aspect-[4/3] w-36 shrink-0 sm:w-44"
								/>
								<span>
									<span className="block text-[14px] text-dim">{label}</span>
									<span className="font-semibold text-[21px]">{other.title}</span>
								</span>
							</Link>
						) : null,
					)}
				</nav>
			</main>
			<Footer locale={locale} />
			<JsonLd data={projectStructuredData(project, figures, locale)} />
		</div>
	);
}
