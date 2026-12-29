import Link from "next/link";
import { getMessages, type Locale } from "@/lib/i18n";
import { type Answer, answerParts } from "@/lib/search/stream";

/** The model's answer with its sources, which the numbers in it lead to. */
export function AnswerView({
	answer,
	locale,
	onFollow,
}: {
	answer: Answer;
	locale: Locale;
	onFollow?: () => void;
}) {
	const t = getMessages(locale).search;
	const parts = answerParts(answer.text, answer.sources.length);
	const used = [...new Set(parts.flatMap((p) => ("source" in p ? [p.source] : [])))];
	return (
		<>
			<p
				className="whitespace-pre-line text-pretty text-[17px]"
				aria-live="polite"
				aria-busy={!answer.done}
			>
				{parts.map((part, i) =>
					"text" in part ? (
						part.text
					) : (
						// biome-ignore lint/suspicious/noArrayIndexKey: the parts only ever grow at the end.
						<sup key={i} className="mx-0.5 text-[12px] text-dim">
							{/* Read out and copied as "[1]", not run into the word before it. */}
							<span className="sr-only"> [</span>
							{part.source}
							<span className="sr-only">]</span>
						</sup>
					),
				)}
			</p>
			{answer.done && used.length > 0 ? (
				<>
					<h3 className="mt-4 text-[14px] text-dim">{t.sources}</h3>
					<ol className="mt-1 text-[15px]">
						{used.map((n) => {
							const source = answer.sources[n - 1];
							if (!source) return null;
							return (
								<li key={n} className="flex gap-2.5">
									<span className="text-dim tabular-nums">{n}</span>
									<Link
										href={source.url}
										onClick={onFollow}
										className="min-h-6 underline decoration-line underline-offset-3 hover:decoration-current"
									>
										{source.heading ? `${source.title}, ${source.heading}` : source.title}
									</Link>
								</li>
							);
						})}
					</ol>
				</>
			) : null}
			<p className="mt-4 text-[14px] text-dim">{t.note}</p>
		</>
	);
}
