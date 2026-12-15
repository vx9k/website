import { Footer } from "@/components/footer";
import { Nav } from "@/components/nav";

export default function Home() {
	return (
		<div className="mx-auto max-w-[56rem] px-5 py-7 sm:px-8">
			<Nav />
			<main id="main">
				<h1 className="mt-14 mb-10 font-medium text-[1.75rem] leading-[1.1] tracking-[-0.025em] sm:text-4xl">
					[Your one line.]
				</h1>
			</main>
			<Footer />
		</div>
	);
}
