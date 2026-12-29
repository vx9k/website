import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { Shell } from "@/components/shell";
import { isAdmin } from "@/lib/admin-guard";
import { relativeTime } from "@/lib/format";
import { countByStatus, listHeld, listPublished, type PublishedNote } from "@/lib/notes";
import { viewsSince } from "@/lib/views";
import { approveNote, deleteNote } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const heading = "mb-4 font-semibold text-[21px]";

function Note({ note, now, children }: { note: PublishedNote; now: string; children: ReactNode }) {
	return (
		<li className="h-plate p-5">
			<p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
				<span className="font-medium">{note.name}</span>
				{note.website ? <span className="break-all text-dim">{note.website}</span> : null}
				<time dateTime={note.createdAt} className="text-[14px] text-dim">
					{relativeTime(note.createdAt, now, "en")}
				</time>
			</p>
			{children}
		</li>
	);
}

function Delete({ note }: { note: PublishedNote }) {
	return (
		<form action={deleteNote.bind(null, note.id)}>
			<button type="submit" className="h-button h-plate !text-danger">
				Delete<span className="sr-only"> the note from {note.name}</span>
			</button>
		</form>
	);
}

export default async function AdminPage() {
	const { env } = getCloudflareContext();
	// The Worker already answers 403 without Access; this is the page's own check.
	if (!(await isAdmin(await headers(), env)))
		return (
			<Shell locale="en" path="/" title="Not allowed">
				{null}
			</Shell>
		);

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
		<Shell locale="en" path="/" title="Admin">
			<dl className="mt-10 grid gap-2.5 sm:grid-cols-3">
				{stats.map(([name, value]) => (
					<div key={name} className="h-plate flex flex-col-reverse justify-end gap-1 p-5">
						<dt className="text-[14px] text-dim">{name}</dt>
						<dd className="font-bold text-[32px] leading-none tracking-[-0.03em]">
							{value.toLocaleString("en")}
						</dd>
					</div>
				))}
			</dl>

			<section aria-labelledby="queue" className="mt-14">
				<h2 id="queue" className={heading}>
					Waiting for a look
				</h2>
				{held.length === 0 ? (
					<p className="text-dim">Nothing waiting.</p>
				) : (
					<ol className="grid gap-2.5">
						{held.map((note) => (
							<Note key={note.id} note={note} now={nowIso}>
								<p className="mt-1 text-[14px] text-dim">Held: {note.reason}</p>
								<p className="mt-3 whitespace-pre-line break-words text-[17px]">{note.original}</p>
								<div className="mt-4 flex flex-wrap gap-2.5">
									<form action={approveNote.bind(null, note.id)}>
										<button type="submit" className="h-button h-lit">
											Approve
										</button>
									</form>
									<Delete note={note} />
								</div>
							</Note>
						))}
					</ol>
				)}
			</section>

			<section aria-labelledby="published" className="mt-14">
				<h2 id="published" className={heading}>
					Published
				</h2>
				{published.length === 0 ? (
					<p className="text-dim">No notes yet.</p>
				) : (
					<ol className="grid gap-2.5">
						{published.map((note) => (
							<Note key={note.id} note={note} now={nowIso}>
								<div className="mt-1.5 flex flex-wrap items-end justify-between gap-4">
									<p className="min-w-0 whitespace-pre-line break-words text-[17px]">{note.body}</p>
									<Delete note={note} />
								</div>
							</Note>
						))}
					</ol>
				)}
			</section>
		</Shell>
	);
}
