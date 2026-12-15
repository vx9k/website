import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { JsonLd } from "@/components/json-ld";
import { Nav } from "@/components/nav";
import { OrgContributions } from "@/components/org-contributions";
import { ProjectCard } from "@/components/project-card";
import { getGithubData } from "@/lib/github/data";
import { ALSO_PUBLIC, getProjects } from "@/lib/projects";
import { HOME_LINE } from "@/lib/site";
import { homeStructuredData } from "@/lib/structured-data";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
	const github = await getGithubData();
	const [lead, ...rest] = getProjects();
	return (
		<div className="mx-auto max-w-[56rem] px-5 py-7 sm:px-8">
			<Nav />
			<main id="main">
				<h1 className="mt-14 mb-10 font-medium text-[1.75rem] leading-[1.1] tracking-[-0.025em] sm:text-4xl">
					{HOME_LINE}
				</h1>
				<section id="work" aria-label="Work" className="flex scroll-mt-6 flex-col gap-2.5">
					{lead ? (
						<ProjectCard
							project={lead}
							figures={github?.repos[lead.repo]}
							now={github?.fetchedAt}
							lead
						/>
					) : null}
					{rest.map((project) => (
						<ProjectCard
							key={project.slug}
							project={project}
							figures={github?.repos[project.repo]}
							now={github?.fetchedAt}
						/>
					))}
				</section>
				<div className="mt-5 flex flex-wrap justify-between gap-x-6 gap-y-1 text-muted text-xs">
					<p>
						Also public:{" "}
						{ALSO_PUBLIC.map((repo, i) => (
							<span key={repo}>
								{i > 0 ? " · " : null}
								<a
									href={`https://github.com/vx9k/${repo}`}
									className="inline-flex min-h-6 items-center hover:text-fg"
								>
									{repo}
								</a>
							</span>
						))}
					</p>
					{github ? (
						<p className="inline-flex min-h-6 items-center">
							{github.contributionsThisYear.toLocaleString("en")} contributions on GitHub this year
						</p>
					) : null}
				</div>
				{github?.org ? <OrgContributions org={github.org} /> : null}
			</main>
			<Footer />
			<JsonLd data={homeStructuredData()} />
		</div>
	);
}
