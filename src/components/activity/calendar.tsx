"use client";

import { type KeyboardEvent, type PointerEvent, useState } from "react";
import { dayAt, levels } from "@/lib/activity";
import { longDate, shortMonth } from "@/lib/format";
import type { Calendar as Data } from "@/lib/github/types";
import { getMessages, type Locale } from "@/lib/i18n";

// From the page's own dark to lit steel: in Harpia, brightness marks what is on.
const LEVEL = [
	"bg-fg/[0.07]",
	"bg-[color-mix(in_oklab,var(--lit)_30%,var(--container-highest))]",
	"bg-[color-mix(in_oklab,var(--lit)_52%,var(--container-highest))]",
	"bg-[color-mix(in_oklab,var(--lit)_76%,var(--container-highest))]",
	"bg-lit",
];
const STEP: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
// Narrow screens show the last half year; the older weeks would be too small to see.
const NARROW_WEEKS = 26;

/**
 * A year of contributions, a column a week. Pointing at a day or moving over them with
 * the arrow keys reads it out; as a slider, it does so in a screen reader too.
 */
export function Calendar({ calendar, locale }: { calendar: Data; locale: Locale }) {
	const t = getMessages(locale).activity;
	const last = calendar.days.length - 1;
	const [day, setDay] = useState<number | null>(null);
	if (last < 0) return null;

	const at = day ?? last;
	const text = (i: number) => t.day(calendar.days[i] ?? 0, longDate(dayAt(calendar, i), locale));
	const level = levels(calendar.days);
	const weeks = Math.ceil(calendar.days.length / 7);
	const hidden = (week: number) => (week < weeks - NARROW_WEEKS ? "hidden md:block" : "");
	// A month is named over the first week that starts in it.
	const month = (week: number) => dayAt(calendar, week * 7).slice(0, 7);
	const names = Array.from({ length: weeks }, (_, week) =>
		week > 0 && month(week) !== month(week - 1) ? shortMonth(month(week), locale) : "",
	);

	const move = (event: KeyboardEvent) => {
		const target =
			event.key === "Home" ? 0 : event.key === "End" ? last : at + (STEP[event.key] ?? Number.NaN);
		if (Number.isNaN(target)) return;
		event.preventDefault();
		setDay(Math.min(last, Math.max(0, target)));
	};
	const point = (event: PointerEvent) => {
		const index = (event.target as HTMLElement).dataset.day;
		if (index !== undefined) setDay(Number(index));
	};

	return (
		<div>
			<div
				aria-hidden="true"
				className="mb-1.5 grid h-4 auto-cols-fr grid-flow-col gap-[3px] text-[12px] text-dim leading-4 sm:gap-1"
			>
				{names.map((name, week) => (
					<span key={month(week) + String(week)} className={`relative ${hidden(week)}`}>
						<span className="absolute left-0">{name}</span>
					</span>
				))}
			</div>
			<div
				role="slider"
				tabIndex={0}
				aria-label={t.contributions}
				aria-valuemin={0}
				aria-valuemax={last}
				aria-valuenow={at}
				aria-valuetext={text(at)}
				aria-describedby="calendar-note"
				onKeyDown={move}
				onPointerOver={point}
				onPointerLeave={() => setDay(null)}
				className="grid touch-pan-y auto-cols-fr grid-flow-col grid-rows-7 gap-[3px] rounded-item sm:gap-1"
			>
				{calendar.days.map((_, i) => (
					<span
						key={dayAt(calendar, i)}
						data-day={i}
						className={`aspect-square rounded-[25%] ${LEVEL[level[i] ?? 0]} ${hidden(Math.floor(i / 7))} ${day === i ? "outline-2 outline-accent outline-offset-1" : ""}`}
					/>
				))}
			</div>
			<div className="mt-3 flex min-h-6 flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[14px] text-dim">
				<p>{day === null ? t.contributionsYear(calendar.total) : text(day)}</p>
				<p className="flex items-center gap-1.5" aria-hidden="true">
					{t.less}
					{LEVEL.map((color) => (
						<span key={color} className={`size-3 rounded-[25%] ${color}`} />
					))}
					{t.moreOf}
				</p>
			</div>
			<p id="calendar-note" className="sr-only">
				{t.calendarNote}
			</p>
		</div>
	);
}
