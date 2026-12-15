import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Banner } from "@/components/banner";
import { Footer } from "@/components/footer";
import { JsonLd } from "@/components/json-ld";
import { Nav } from "@/components/nav";
import { ScreenshotDialog } from "@/components/screenshot-dialog";
import { relativeTime } from "@/lib/format";
import { getGithubData } from "@/lib/github/data";
import { getProject, getProjects } from "@/lib/projects";
import { projectStructuredData } from "@/lib/structured-data";

type Props = { params: Promise<{ slug: string }> };

// Only the projects in content/ exist; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
	return getProjects().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const project = getProject((await params).slug);
	return project
		? {
				title: project.title,
				description: project.description,
				alternates: { canonical: `/work/${project.slug}` },
				openGraph: {
					title: project.title,
					description: project.description,
					url: `/work/${project.slug}`,
					images: [
						{ url: `/og/work/${project.slug}.png`, width: 1200, height: 630, alt: project.title },
					],
				},
			}
		: {};
}

const label = "font-medium text-[0.6875rem] text-muted uppercase leading-[1.4] tracking-[0.08em]";
const pill = "inline-flex min-h-6 items-center border border-line-strong px-2 text-muted text-xs";
const link =
	"inline-flex min-h-6 items-center underline decoration-line-strong underline-offset-4 hover:decoration-fg";

export default async function ProjectPage({ params }: Props) {
	const project = getProject((await params).slug);
	if (!project) notFound();
	const github = await getGithubData();
	const figures = github?.repos[project.repo];
	const source = figures?.url ?? `https://github.com/vx9k/${project.repo}`;

	return (
		<div className="mx-auto max-w-[56rem] px-5 py-7 sm:px-8">
			<Nav current="work" />
			<main id="main" className="mt-8">
				<header className="relative">
					<Banner src={project.banner.src} alt={project.banner.alt} size="header" priority />
					<h1 className="absolute bottom-3 left-4 font-medium text-[1.75rem] leading-[1.1] tracking-[-0.025em] sm:bottom-5 sm:left-6 sm:text-4xl">
						{project.title}
					</h1>
				</header>
				<ul aria-label="Tags" className="mt-4 flex flex-wrap gap-2">
					{project.tags.map((tag) => (
						<li key={tag} className={pill}>
							{tag}
						</li>
					))}
					{figures ? (
						<>
							<li className={pill}>
								<span aria-hidden="true">★&nbsp;</span>
								{figures.stars}
								<span className="sr-only"> {figures.stars === 1 ? "star" : "stars"}</span>
							</li>
							<li className={pill}>
								updated {relativeTime(figures.pushedAt, github?.fetchedAt ?? figures.pushedAt)}
							</li>
						</>
					) : null}
				</ul>
				<p className="mt-6 text-muted">{project.description}</p>
				<div
					className="mt-4 flex max-w-[65ch] flex-col gap-3"
					// Built at build time from content/projects by marked; never visitor input.
					// biome-ignore lint/security/noDangerouslySetInnerHtml: trusted, repo-authored Markdown.
					dangerouslySetInnerHTML={{ __html: project.bodyHtml }}
				/>
				<div className="mt-10 grid gap-8 sm:grid-cols-2">
					<section aria-labelledby="links">
						<h2 id="links" className={label}>
							Links
						</h2>
						<ul className="mt-2 flex flex-col gap-1">
							<li>
								<a href={source} className={link}>
									Source <span aria-hidden="true">&nbsp;↗</span>
								</a>
							</li>
							{figures?.latestRelease ? (
								<li>
									<a href={figures.latestRelease.url} className={link}>
										Latest release, {figures.latestRelease.tag}{" "}
										<span aria-hidden="true">&nbsp;↗</span>
									</a>
								</li>
							) : null}
						</ul>
					</section>
					{figures && github ? (
						<section aria-labelledby="activity">
							<h2 id="activity" className={label}>
								Activity
							</h2>
							<ul className="mt-2 flex flex-col gap-1 text-muted">
								<li>{figures.commits.toLocaleString("en")} commits by vx</li>
								<li>Last push {relativeTime(figures.pushedAt, github.fetchedAt)}</li>
							</ul>
						</section>
					) : null}
				</div>
				{project.screenshots.length > 0 ? (
					<section aria-labelledby="screenshots" className="mt-10">
						<h2 id="screenshots" className={label}>
							Screenshots
						</h2>
						<div className="mt-3">
							<ScreenshotDialog images={project.screenshots} idPrefix={project.slug} />
						</div>
					</section>
				) : null}
			</main>
			<Footer />
			<JsonLd data={projectStructuredData(project, figures)} />
		</div>
	);
}
