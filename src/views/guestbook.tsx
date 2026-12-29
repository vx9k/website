import { GuestbookForm } from "@/components/forms/guestbook-form";
import { Reactions } from "@/components/live/reactions";
import { Shell } from "@/components/shell";
import { relativeTime } from "@/lib/format";
import { getGuestbook } from "@/lib/guestbook-data";
import { getMessages, type Locale } from "@/lib/i18n";

export async function GuestbookPage({ locale }: { locale: Locale }) {
	const t = getMessages(locale).guestbook;
	const guestbook = await getGuestbook();
	const notes = guestbook?.notes ?? [];
	return (
		<Shell
			locale={locale}
			path="/guestbook"
			current="guestbook"
			title={t.title}
			lead={t.lead(guestbook?.published ?? 0)}
		>
			<div className="mt-12 grid items-start gap-x-14 gap-y-12 lg:grid-cols-[1fr_1fr]">
				<GuestbookForm locale={locale} />
				<section aria-labelledby="notes">
					<h2 id="notes" className="sr-only">
						{t.notes}
					</h2>
					{guestbook && notes.length > 0 ? (
						<ol className="grid gap-2.5">
							{notes.map((note) => (
								<li key={note.id} className="h-plate p-5">
									<p className="flex flex-wrap items-baseline justify-between gap-x-4">
										{note.website ? (
											<a href={note.website} rel="nofollow ugc noopener">
												{note.name}
											</a>
										) : (
											<span className="font-medium">{note.name}</span>
										)}
										<time
											dateTime={note.createdAt}
											title={note.createdAt}
											className="text-[14px] text-dim"
										>
											{relativeTime(note.createdAt, guestbook.renderedAt, locale)}
										</time>
									</p>
									<p className="mt-1.5 mb-4 whitespace-pre-line break-words text-[17px]">
										{note.body}
									</p>
									<Reactions note={note.id} locale={locale} />
								</li>
							))}
						</ol>
					) : (
						<p className="text-dim">{t.empty}</p>
					)}
				</section>
			</div>
		</Shell>
	);
}
