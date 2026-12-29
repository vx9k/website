import Link from "next/link";
import { Calendar } from "@/components/activity/calendar";
import { AlsoPublic } from "@/components/also-public";
import { Footer } from "@/components/footer";
import { ArrowIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { Nav } from "@/components/nav";
import { ProjectCard } from "@/components/project-card";
import { HEADING, WRAP } from "@/components/shell";
import { StrandsScene } from "@/components/strands";
import { getGithubData } from "@/lib/github/data";
import { getMessages, type Locale, localePath } from "@/lib/i18n";
import { getProjects } from "@/lib/projects";
import { homeStructuredData } from "@/lib/structured-data";

export async function HomePage({ locale }: { locale: Locale }) {
	const t = getMessages(locale).home;
	const github = await getGithubData();
	const [lead, ...rest] = getProjects();
	return (
		<>
			<div className={`${WRAP} absolute inset-x-0 top-4 z-10 sm:top-6`}>
				<Nav locale={locale} path="/" glass />
			</div>
			<main id="main" className="pb-10">
				<div className="hero relative flex min-h-[min(88svh,820px)] flex-col">
					<StrandsScene locale={locale} />
					<div className={`${WRAP} relative mt-auto pt-54 pb-10 md:my-auto md:pt-32 md:pb-14`}>
						<h1 className="max-w-[4.6em] font-bold text-[clamp(56px,11vw,132px)] leading-[0.95] tracking-[-0.045em]">
							{t.line}
						</h1>
						<p className="mt-7 max-w-[19em] text-pretty text-[clamp(18px,2.2vw,23px)] leading-snug tracking-[-0.01em]">
							{t.who}
						</p>
						<div className="mt-8 flex flex-wrap gap-2.5">
							<Link href={localePath(locale, "/#work")} className="h-button h-lit">
								{t.seeWork}
							</Link>
							<Link href={localePath(locale, "/contact")} className="h-button h-glass">
								{t.getInTouch}
							</Link>
						</div>
					</div>
				</div>

				<div className={`${WRAP} grid gap-[clamp(72px,10vw,120px)] pt-[clamp(56px,8vw,96px)]`}>
					<p className="max-w-[32em] text-pretty text-[clamp(22px,3vw,32px)] leading-snug tracking-[-0.02em]">
						{t.what}
					</p>

					<section id="work" aria-labelledby="work-heading">
						<h2 id="work-heading" className={HEADING}>
							{t.work}
						</h2>
						<p className="mt-3 mb-8 text-[17px] text-dim">{t.workLead}</p>
						<div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
							{lead ? <ProjectCard project={lead} github={github} locale={locale} wide /> : null}
							{rest.map((project) => (
								<ProjectCard key={project.slug} project={project} github={github} locale={locale} />
							))}
							<AlsoPublic github={github} locale={locale} />
						</div>
					</section>

					{github ? (
						<section aria-labelledby="activity-heading">
							<div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
								<h2 id="activity-heading" className={HEADING}>
									{t.activity}
								</h2>
								<Link href={localePath(locale, "/activity")} className="h-button h-plate">
									{t.activityMore}
									<ArrowIcon />
								</Link>
							</div>
							<div className="h-plate p-5 sm:p-7">
								<Calendar calendar={github.calendar} locale={locale} />
							</div>
						</section>
					) : null}

					<section
						aria-labelledby="open-heading"
						className="h-plate flex flex-wrap items-end justify-between gap-x-10 gap-y-7 p-7 sm:p-10"
					>
						<div>
							<h2 id="open-heading" className={HEADING}>
								{t.availability}
							</h2>
							<p className="mt-3 max-w-[34em] text-pretty text-[17px] text-dim">
								{t.availabilityText}
							</p>
						</div>
						<div className="flex flex-wrap gap-2.5">
							<Link href={localePath(locale, "/contact")} className="h-button h-lit">
								{t.write}
							</Link>
							<Link href={localePath(locale, "/guestbook")} className="h-button h-plate">
								{t.sign}
							</Link>
						</div>
					</section>
				</div>
			</main>
			<div className={WRAP}>
				<Footer locale={locale} />
			</div>
			<JsonLd data={homeStructuredData(locale)} />
		</>
	);
}
