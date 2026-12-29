import Image from "next/image";
import { ViewTransition } from "react";
import { artOf } from "@/lib/projects";

/**
 * A project's picture for the theme on screen. Both are in the page; the stylesheet hides
 * one, and a hidden lazy image is never fetched. The name ties the card's picture to the
 * page's, so it moves from one to the other.
 */
export function Art({
	slug,
	alt,
	sizes,
	className = "",
}: {
	slug: string;
	alt: string;
	sizes: string;
	className?: string;
}) {
	return (
		<ViewTransition name={`picture-${slug}`} share="picture" default="none">
			<div className={`relative overflow-hidden ${className}`}>
				<Image
					src={artOf(slug, "night")}
					alt={alt}
					fill
					sizes={sizes}
					className="by-night object-cover"
				/>
				<Image
					src={artOf(slug, "day")}
					alt={alt}
					fill
					sizes={sizes}
					className="by-day object-cover"
				/>
			</div>
		</ViewTransition>
	);
}
