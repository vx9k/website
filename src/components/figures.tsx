import { relativeTime } from "@/lib/format";
import type { RepoFigures } from "@/lib/github/types";

/** `★ 1 · C · updated 3 days ago`, read aloud as words rather than symbols. */
export function Figures({ repo, now }: { repo: RepoFigures; now: string }) {
	return (
		<p className="whitespace-nowrap text-muted text-xs">
			<span aria-hidden="true">★ </span>
			{repo.stars}
			<span className="sr-only"> {repo.stars === 1 ? "star" : "stars"}</span>
			{repo.language ? <> · {repo.language}</> : null} · updated {relativeTime(repo.pushedAt, now)}
		</p>
	);
}
