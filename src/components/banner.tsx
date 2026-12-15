import Image from "next/image";

const RATIO = { lead: "aspect-[21/9]", card: "aspect-[3/1]", header: "aspect-[12/5]" } as const;
const SIZES = "(min-width: 56rem) 56rem, 100vw";

/**
 * A screenshot that fills its frame and fades into the page at the bottom. Inside a
 * card link (`group`), it lifts and brightens on hover, only when motion is allowed.
 */
export function Banner({
	src,
	alt,
	size,
	priority = false,
}: {
	src: string;
	alt: string;
	size: keyof typeof RATIO;
	priority?: boolean;
}) {
	return (
		<div className={`relative overflow-hidden ${RATIO[size]}`}>
			<Image
				src={src}
				alt={alt}
				fill
				sizes={SIZES}
				priority={priority}
				className="object-cover group-hover:brightness-[1.08] motion-safe:transition motion-safe:duration-150 motion-safe:ease-out motion-safe:group-hover:-translate-y-0.5"
			/>
			<div
				aria-hidden="true"
				className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,var(--color-bg))]"
			/>
		</div>
	);
}
