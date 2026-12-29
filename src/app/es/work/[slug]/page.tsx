import type { Metadata } from "next";
import { getProjects } from "@/lib/projects";
import { projectMetadata } from "@/views/metadata";
import { ProjectPage } from "@/views/project";

type Props = { params: Promise<{ slug: string }> };

// Only the projects in content/ exist; any other slug is a 404.
export const dynamicParams = false;
export const generateStaticParams = () => getProjects().map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	return projectMetadata("es", (await params).slug);
}

export default async function Page({ params }: Props) {
	return <ProjectPage locale="es" slug={(await params).slug} />;
}
