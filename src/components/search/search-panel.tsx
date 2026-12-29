"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { getMessages, type Locale } from "@/lib/i18n";
import { type AskProblem, askSite, searchSite } from "@/lib/search/client";
import type { SearchResult } from "@/lib/search/search";
import type { Answer } from "@/lib/search/stream";
import { useThemeChoice } from "@/lib/theme";
import { turnstileToken } from "@/lib/turnstile-widget";
import { SearchIcon } from "../icons";
import { AnswerView } from "./answer";

const PAUSE_MS = 250;
const SHORTEST = 2;
const EMPTY: Answer = { text: "", sources: [], done: false };

type Asked = { state: "waiting" | "answering" | "done"; answer: Answer } | { problem: AskProblem };

/**
 * Search and ask in one field. Results follow the typing; Enter also searches by meaning,
 * and Ask hands the question to the model. `onFollow` runs when a link is followed.
 */
export default function SearchPanel({
	locale,
	focus = false,
	onFollow,
}: {
	locale: Locale;
	focus?: boolean;
	onFollow?: () => void;
}) {
	const t = getMessages(locale).search;
	const theme = useThemeChoice();
	const id = useId();
	const [query, setQuery] = useState("");
	const [results, setResults] = useState<SearchResult[] | null>(null);
	const [asked, setAsked] = useState<Asked | null>(null);
	const field = useRef<HTMLInputElement>(null);
	const check = useRef<HTMLDivElement>(null);
	// Only the latest search and the latest question may still change the page.
	const searching = useRef<AbortController>(null);
	const asking = useRef<AbortController>(null);

	const run = async (text: string, meaning: boolean) => {
		searching.current?.abort();
		const controller = new AbortController();
		searching.current = controller;
		try {
			const found = await searchSite(text, locale, { meaning, signal: controller.signal });
			if (!controller.signal.aborted) setResults(found);
		} catch {
			// Stopped by a newer search, or offline: what is on the page stays.
		}
	};
	const typed = useRef<ReturnType<typeof setTimeout>>(undefined);
	const change = (text: string) => {
		setQuery(text);
		clearTimeout(typed.current);
		if (text.trim().length < SHORTEST) {
			searching.current?.abort();
			setResults(null);
		} else typed.current = setTimeout(() => run(text.trim(), false), PAUSE_MS);
	};

	useEffect(() => {
		if (focus) field.current?.focus();
	}, [focus]);
	useEffect(() => {
		// The form still leads to /search?q= before the script has loaded.
		const linked = new URLSearchParams(location.search).get("q");
		if (field.current && linked) {
			field.current.value = linked;
			field.current.form?.requestSubmit();
		}
		return () => {
			clearTimeout(typed.current);
			searching.current?.abort();
			asking.current?.abort();
		};
	}, []);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const text = field.current?.value.trim() ?? "";
		clearTimeout(typed.current);
		setQuery(field.current?.value ?? "");
		if (text) run(text, true);
	};

	const ask = async () => {
		const question = query.trim();
		if (!question || !check.current) return field.current?.focus();
		asking.current?.abort();
		const controller = new AbortController();
		asking.current = controller;
		const { signal } = controller;
		const show = (next: Asked) => {
			if (!signal.aborted) setAsked(next);
		};
		show({ state: "waiting", answer: EMPTY });
		let answer = EMPTY;
		let problem: AskProblem | null = "human";
		try {
			const token = await turnstileToken(check.current, locale, theme);
			problem = "failed";
			problem = await askSite(question, locale, token, {
				signal,
				onAnswer: (next) => {
					answer = next;
					show({ state: "answering", answer });
				},
			});
		} catch {
			// Turnstile or the connection gave up; `problem` says which.
		}
		show(problem ? { problem } : { state: "done", answer: { ...answer, done: true } });
	};
	const busy = asked !== null && "state" in asked && asked.state !== "done";

	return (
		<div>
			<form
				onSubmit={submit}
				action={locale === "es" ? "/es/search" : "/search"}
				className="flex flex-wrap gap-2.5"
			>
				<div className="relative min-w-56 flex-1">
					<span className="pointer-events-none absolute inset-y-0 left-4 z-1 grid place-items-center text-dim">
						<SearchIcon />
					</span>
					<input
						ref={field}
						name="q"
						type="search"
						maxLength={300}
						autoComplete="off"
						aria-label={t.field}
						placeholder={t.placeholder}
						value={query}
						onChange={(e) => change(e.currentTarget.value)}
						className="h-groove h-field !pl-12"
					/>
				</div>
				<button type="submit" className="sr-only">
					{t.submit}
				</button>
				<button type="button" onClick={ask} disabled={busy} className="h-button h-lit">
					{busy ? t.asking : t.ask}
				</button>
			</form>
			<div ref={check} className="mt-2.5 empty:hidden" />

			{asked ? (
				<section aria-labelledby={`${id}-answer`} className="mt-6">
					<h2 id={`${id}-answer`} className="mb-2 font-semibold text-[17px]">
						{t.answer}
					</h2>
					{"problem" in asked ? (
						<p role="alert" className="text-danger">
							{t.error[asked.problem]}
						</p>
					) : (
						<AnswerView answer={asked.answer} locale={locale} onFollow={onFollow} />
					)}
				</section>
			) : null}

			{results ? (
				<section aria-labelledby={`${id}-results`} className="mt-6">
					<h2 id={`${id}-results`} className="font-semibold text-[17px]">
						{t.results}
					</h2>
					<p role="status" className="text-[14px] text-dim">
						{t.count(results.length)}
					</p>
					<ol className="-mx-3 mt-2">
						{results.map((result) => (
							<li key={`${result.url} ${result.heading}`}>
								<Link
									href={result.url}
									onClick={onFollow}
									className="block rounded-item px-3 py-2.5 hover:bg-chosen hover:text-on-chosen focus-visible:bg-chosen focus-visible:text-on-chosen"
								>
									<span className="font-medium">
										{result.heading ? `${result.title}, ${result.heading}` : result.title}
									</span>
									<span className="line-clamp-2 text-[15px] opacity-80">{result.excerpt}</span>
								</Link>
							</li>
						))}
					</ol>
				</section>
			) : null}
		</div>
	);
}
