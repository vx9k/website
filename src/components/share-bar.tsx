/** vx's part of a repo's commits, lit in a groove. The numbers are always written beside it. */
export function ShareBar({ mine, all }: { mine: number; all: number }) {
	if (all === 0) return null;
	return (
		<div className="h-groove h-2.5 overflow-hidden rounded-full" aria-hidden="true">
			<div
				className="h-lit h-full rounded-full !shadow-none"
				style={{ width: `${Math.max(3, (mine / all) * 100)}%` }}
			/>
		</div>
	);
}
