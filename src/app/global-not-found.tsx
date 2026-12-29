import type { Metadata } from "next";
import Link from "next/link";
import { Document } from "@/components/root-layout";
import { Shell } from "@/components/shell";
import { getMessages, localePath } from "@/lib/i18n";
import { rootMetadata } from "@/views/metadata";

export { viewport } from "@/components/root-layout";

export const metadata: Metadata = {
	...rootMetadata("en"),
	title: getMessages("en").notFound.title,
};

// One page answers for every address that doesn't exist, whatever its language, so it
// says so in both.
export default function NotFound() {
	const en = getMessages("en").notFound;
	const es = getMessages("es").notFound;
	return (
		<Document locale="en">
			<Shell locale="en" path="/" title={en.title} lead={en.text}>
				<Link href="/" className="h-button h-lit mt-6">
					{en.home}
				</Link>
				<div lang="es" className="mt-14">
					<h2 className="font-semibold text-[21px]">{es.title}</h2>
					<p className="mt-1.5 text-[17px] text-dim">{es.text}</p>
					<a href={localePath("es", "/")} hrefLang="es" className="h-button h-plate mt-5">
						{es.home}
					</a>
				</div>
			</Shell>
		</Document>
	);
}
