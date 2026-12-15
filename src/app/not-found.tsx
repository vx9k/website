import Link from "next/link";
import { Footer } from "@/components/footer";
import { Nav } from "@/components/nav";

export default function NotFound() {
	return (
		<div className="mx-auto max-w-[56rem] px-5 py-7 sm:px-8">
			<Nav />
			<main id="main">
				<h1 className="mt-14 mb-4 font-medium text-[1.75rem] leading-[1.1] tracking-[-0.025em] sm:text-4xl">
					Nothing here
				</h1>
				<p className="text-muted">
					This page doesn't exist.{" "}
					<Link
						href="/"
						className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg"
					>
						Go home
					</Link>
					.
				</p>
			</main>
			<Footer />
		</div>
	);
}
