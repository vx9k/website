import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Nav } from "@/components/nav";
import { isAdmin } from "@/lib/admin-guard";
import { relativeTime } from "@/lib/format";
import { countByStatus, listHeld, listPublished } from "@/lib/notes";
import { viewsSince } from "@/lib/views";
import { approveNote, deleteNote } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · vx", robots: { index: false, follow: false } };

const label = "font-medium text-[0.6875rem] text-muted uppercase leading-[1.4] tracking-[0.08em]";
const primary = "min-h-6 bg-fg px-3.5 py-1.5 font-medium text-bg text-xs";
const ghost = "min-h-6 border border-line-strong px-3.5 py-1.5 font-medium text-fg text-xs";

export default async function AdminPage() {
	const { env } = getCloudflareContext();
	// The Worker already answers 403 without Access; this is the page's own check.
	if (!(await isAdmin(await headers(), env))) {
		return (
			<main id="main" className="mx-auto max-w-[56rem] px-5 py-7 sm:px-8">
				<h1 className="mt-14 font-medium text-[1.75rem] sm:text-4xl">Not allowed</h1>
			</main>
		);
	}

	const now = new Date();
	const since = new Date(now.getTime() - 30 * 86_400_000).toISOString().slice(0, 10);
	const [counts, held, published, views] = await Promise.all([
		countByStatus(env.DB),
		listHeld(env.DB),
		listPublished(env.DB),
		viewsSince(env.DB, since),
	]);
	const nowIso = now.toISOString();
	const stats = [
		["Waiting", counts.held],
		["Published", counts.published],
		["Views, last 30 days", views],
	] as const;

	return (
		<div className="mx-auto max-w-[56rem] px-5 py-7 sm:px-8">
			<Nav />
			<main id="main">
				<h1 className="mt-14 mb-10 font-medium text-[1.75rem] leading-[1.1] tracking-[-0.025em] sm:text-4xl">
					Admin
				</h1>
				<dl className="grid grid-cols-3 gap-2.5">
					{stats.map(([name, value]) => (
						<div key={name} className="border border-line px-4 py-3.5">
							<dt className={label}>{name}</dt>
							<dd className="mt-1 text-base">{value.toLocaleString("en")}</dd>
						</div>
					))}
				</dl>

				<section aria-labelledby="queue" className="mt-12">
					<h2 id="queue" className={label}>
						Waiting for a look
					</h2>
					{held.length === 0 ? (
						<p className="mt-3 text-muted">Nothing waiting.</p>
					) : (
						<ol className="mt-3 flex flex-col gap-2.5">
							{held.map((note) => (
								<li key={note.id} className="border border-line px-4 py-3.5">
									<p className="flex flex-wrap items-center gap-2 text-xs">
										<span className="text-fg">{note.name}</span>
										{note.website ? <span className="text-muted">{note.website}</span> : null}
										<time dateTime={note.createdAt} className="text-muted">
											{relativeTime(note.createdAt, nowIso)}
										</time>
										<span className="inline-flex min-h-6 items-center border border-flag/50 px-2 text-flag">
											{note.reason}
										</span>
									</p>
									<p className="mt-2 whitespace-pre-line break-words">{note.original}</p>
									<div className="mt-3 flex gap-2">
										<form action={approveNote.bind(null, note.id)}>
											<button type="submit" className={primary}>
												Approve
											</button>
										</form>
										<form action={deleteNote.bind(null, note.id)}>
											<button type="submit" className={ghost}>
												Delete
											</button>
										</form>
									</div>
								</li>
							))}
						</ol>
					)}
				</section>

				<section aria-labelledby="published" className="mt-12">
					<h2 id="published" className={label}>
						Published
					</h2>
					{published.length === 0 ? (
						<p className="mt-3 text-muted">No notes yet.</p>
					) : (
						<ol className="mt-3 flex flex-col">
							{published.map((note) => (
								<li
									key={note.id}
									className="flex items-start justify-between gap-4 border-line border-t py-3.5"
								>
									<div className="min-w-0">
										<p className="text-xs">
											<span className="text-fg">{note.name}</span>{" "}
											<time dateTime={note.createdAt} className="text-muted">
												{relativeTime(note.createdAt, nowIso)}
											</time>
										</p>
										<p className="mt-1 whitespace-pre-line break-words">{note.body}</p>
									</div>
									<form action={deleteNote.bind(null, note.id)}>
										<button
											type="submit"
											className={ghost}
											aria-label={`Delete the note from ${note.name}`}
										>
											Delete
										</button>
									</form>
								</li>
							))}
						</ol>
					)}
				</section>
			</main>
		</div>
	);
}
