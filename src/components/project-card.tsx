import Link from "next/link";
import type { RepoFigures } from "@/lib/github/types";
import type { Project } from "@/lib/projects";
import { Banner } from "./banner";
import { Figures } from "./figures";

/** A project on the home page: banner, title, GitHub description and figures, one link. */
export function ProjectCard({
	project,
	figures,
	now,
	lead = false,
}: {
	project: Project;
	figures?: RepoFigures;
	now?: string;
	lead?: boolean;
}) {
	return (
		<article>
			<Link href={`/work/${project.slug}`} className="group block border border-line">
				<Banner
					src={project.banner.src}
					alt={project.banner.alt}
					size={lead ? "lead" : "card"}
					priority={lead}
				/>
				<div className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
					<div className="min-w-0">
						<h2 className="text-base leading-[1.4]">{project.title}</h2>
						<p className="text-muted">{project.description}</p>
					</div>
					{figures && now ? <Figures repo={figures} now={now} /> : null}
				</div>
			</Link>
		</article>
	);
}
