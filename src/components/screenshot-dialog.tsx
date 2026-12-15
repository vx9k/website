import Image from "next/image";

type Shot = { src: string; alt: string };

// Invoker commands (`command`, `commandfor`) open and close a <dialog> without any
// script; `closedby="any"` also closes it on Esc or a click outside. React's types
// know `closedby` but not the invoker attributes yet, so those are spread in.
const opens = (id: string) => ({ command: "show-modal", commandfor: id });
const closes = (id: string) => ({ command: "close", commandfor: id });

/** A strip of screenshots, first one wide; each opens full size in a modal dialog. */
export function ScreenshotDialog({ images, idPrefix }: { images: Shot[]; idPrefix: string }) {
	if (images.length === 0) return null;
	return (
		<ul className="grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1fr_1fr]">
			{images.map((shot, i) => {
				const id = `${idPrefix}-shot-${i}`;
				return (
					<li key={shot.src}>
						<button
							type="button"
							aria-haspopup="dialog"
							className="group block w-full border border-line"
							{...opens(id)}
						>
							<span className="sr-only">View full size: </span>
							<span className="relative block aspect-video overflow-hidden">
								<Image
									src={shot.src}
									alt={shot.alt}
									fill
									sizes="(min-width: 56rem) 28rem, 100vw"
									className="object-cover group-hover:brightness-[1.08] motion-safe:transition motion-safe:duration-150"
								/>
							</span>
						</button>
						<dialog
							id={id}
							aria-label={shot.alt}
							className="m-auto max-h-[90dvh] max-w-[min(90vw,80rem)] border border-line-strong bg-bg p-0 text-fg backdrop:bg-bg/85 motion-safe:transition motion-safe:duration-150 motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0"
							closedby="any"
						>
							<div className="flex justify-end p-2">
								<button
									type="button"
									className="min-h-6 border border-line-strong px-3 py-1 text-xs"
									{...closes(id)}
								>
									Close
								</button>
							</div>
							<Image
								src={shot.src}
								alt={shot.alt}
								width={1600}
								height={900}
								sizes="90vw"
								className="h-auto max-h-[80dvh] w-auto"
							/>
						</dialog>
					</li>
				);
			})}
		</ul>
	);
}
