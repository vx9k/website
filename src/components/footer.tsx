import Link from "next/link";
import { ViewBeacon } from "./view-beacon";

/** The foot of every page: the view count and the way to the guestbook. */
export function Footer() {
	return (
		<footer className="mt-11 flex items-center justify-between border-line border-t pt-3.5 text-muted text-xs">
			<p className="min-h-6 content-center" data-testid="views">
				<ViewBeacon />
			</p>
			<Link href="/guestbook" className="inline-flex min-h-6 items-center hover:text-fg">
				Leave a note in the guestbook
			</Link>
		</footer>
	);
}
