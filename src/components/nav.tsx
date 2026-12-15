import Link from "next/link";

const GITHUB_URL = "https://github.com/vx9k";

/** The bar at the top of every page: vx on the left, the sections on the right. */
export function Nav({ current }: { current?: "work" | "guestbook" }) {
	const item = (active: boolean) =>
		`inline-flex min-h-6 items-center ${active ? "text-fg" : "text-muted hover:text-fg"}`;
	return (
		<header className="flex items-center justify-between text-xs">
			<Link href="/" className="inline-flex min-h-6 items-center text-fg">
				vx
			</Link>
			<nav aria-label="Main">
				<ul className="flex gap-5">
					<li>
						<Link
							href="/#work"
							className={item(current === "work")}
							aria-current={current === "work" ? "page" : undefined}
						>
							Work
						</Link>
					</li>
					<li>
						<Link
							href="/guestbook"
							className={item(current === "guestbook")}
							aria-current={current === "guestbook" ? "page" : undefined}
						>
							Guestbook
						</Link>
					</li>
					<li>
						<a href={GITHUB_URL} className={item(false)}>
							GitHub <span aria-hidden="true">↗</span>
						</a>
					</li>
				</ul>
			</nav>
		</header>
	);
}
