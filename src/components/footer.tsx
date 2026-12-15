import Link from "next/link";

/** The foot of every page: the view count (when known) and the way to the guestbook. */
export function Footer({ views }: { views?: number }) {
	return (
		<footer className="mt-11 flex items-center justify-between border-line border-t pt-3.5 text-muted text-xs">
			<p>
				{views === undefined ? null : (
					<>
						<span aria-hidden="true">◉</span> {views.toLocaleString("en")} views
					</>
				)}
			</p>
			<Link href="/guestbook" className="inline-flex min-h-6 items-center hover:text-fg">
				Leave a note in the guestbook
			</Link>
		</footer>
	);
}
