"use client";

import { useEffect, useState } from "react";
import { relativeTime } from "@/lib/format";
import { getMessages, type Locale } from "@/lib/i18n";
import { useLive } from "@/lib/live/client";
import type { LiveEvent } from "@/lib/live/protocol";

const nameOf = (repo: string) => repo.slice(repo.indexOf("/") + 1);

function describe(event: LiveEvent, locale: Locale): string {
	const t = getMessages(locale).activity;
	const repo = nameOf(event.repo);
	if (event.kind === "push") return t.push(event.commits, repo);
	return event.kind === "release" ? t.release(event.tag, repo) : t.star(repo);
}

/** What just reached GitHub, newest first, as it arrives. */
export function Feed({ locale }: { locale: Locale }) {
	const t = getMessages(locale).activity;
	const { events } = useLive();
	const [now, setNow] = useState<string | null>(null);
	// Read after mounting: the server's clock would differ from the visitor's.
	useEffect(() => {
		const tick = () => setNow(new Date().toISOString());
		tick();
		const timer = setInterval(tick, 60_000);
		return () => clearInterval(timer);
	}, []);

	return (
		<div aria-live="polite" aria-relevant="additions">
			{events.length === 0 ? (
				<p className="text-dim">{t.liveEmpty}</p>
			) : (
				<ol className="grid gap-3">
					{events.slice(0, 6).map((event) => (
						<li key={event.id} className="flex flex-wrap justify-between gap-x-4">
							<a href={event.url}>{describe(event, locale)}</a>
							{now ? (
								<time dateTime={event.at} className="text-[14px] text-dim">
									{relativeTime(event.at, now, locale)}
								</time>
							) : null}
						</li>
					))}
				</ol>
			)}
		</div>
	);
}
