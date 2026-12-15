import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { GuestbookForm } from "@/components/guestbook-form";
import { Nav } from "@/components/nav";
import { relativeTime } from "@/lib/format";
import { getGuestbook } from "@/lib/guestbook-data";
import { TURNSTILE_SCRIPT_ID } from "@/lib/turnstile-site-key";

export const metadata: Metadata = {
	title: "Guestbook",
	alternates: { canonical: "/guestbook" },
	description: "Leave a note for vx.",
};

export default async function GuestbookPage() {
	const guestbook = await getGuestbook();
	const count = guestbook?.published ?? 0;
	return (
		<div className="mx-auto max-w-[56rem] px-5 py-7 sm:px-8">
			<Nav current="guestbook" />
			<main id="main">
				<h1 className="mt-14 font-medium text-[1.75rem] leading-[1.1] tracking-[-0.025em] sm:text-4xl">
					Guestbook
				</h1>
				<p className="mt-2 mb-10 text-muted">
					{count === 1 ? "1 note" : `${count.toLocaleString("en")} notes`} so far. Notes are checked
					automatically; some wait for a quick look first.
				</p>
				{/* Loaded with the page's nonce, added by the Worker. */}
				<script
					id={TURNSTILE_SCRIPT_ID}
					src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
					async
					defer
				/>
				<GuestbookForm />
				<section aria-labelledby="notes-heading" className="mt-12">
					<h2 id="notes-heading" className="sr-only">
						Notes
					</h2>
					{guestbook && guestbook.notes.length > 0 ? (
						<ol className="flex flex-col">
							{guestbook.notes.map((note) => (
								<li key={note.id} className="border-line border-t py-3.5">
									<p className="flex flex-wrap items-baseline gap-x-2 text-xs">
										{note.website ? (
											<a
												href={note.website}
												rel="nofollow ugc noopener"
												className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg"
											>
												{note.name}
											</a>
										) : (
											<span className="text-fg">{note.name}</span>
										)}
										<time dateTime={note.createdAt} title={note.createdAt} className="text-muted">
											{relativeTime(note.createdAt, guestbook.renderedAt)}
										</time>
									</p>
									<p className="mt-1 whitespace-pre-line break-words">{note.body}</p>
								</li>
							))}
						</ol>
					) : (
						<p className="text-muted">No notes yet.</p>
					)}
				</section>
			</main>
			<Footer />
		</div>
	);
}
