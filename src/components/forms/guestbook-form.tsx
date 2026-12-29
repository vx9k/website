"use client";

import { useState } from "react";
import { signGuestbook } from "@/actions/guestbook";
import { getMessages, type Locale } from "@/lib/i18n";
import { NOTE_MAX } from "@/lib/notes";
import { INPUT, Label, problemProps, Result, TextField } from "./field";
import { Turnstile } from "./turnstile";
import { useForm } from "./use-form";

const DONE = ["published", "held"] as const;
const RESULT = "sign-result";

export function GuestbookForm({ locale }: { locale: Locale }) {
	const t = getMessages(locale).guestbook;
	const { code, ok, pending, round, form } = useForm(signGuestbook, DONE);
	const [count, setCount] = useState(0);
	const problem = (field: string) => ({ invalid: code === field, describedBy: RESULT });

	return (
		<form {...form} onReset={() => setCount(0)} className="h-plate grid gap-5 p-5 sm:p-7">
			<div className="grid gap-5 sm:grid-cols-2">
				<TextField
					label={t.name}
					name="name"
					required
					autoComplete="name"
					problem={problem("name")}
				/>
				<TextField
					label={t.website}
					name="website"
					type="url"
					pattern="https://.*"
					autoComplete="url"
					placeholder="https://"
					problem={problem("website")}
				/>
			</div>
			<div className="grid gap-1.5">
				<div className="flex justify-between gap-4">
					<label htmlFor="note">
						<Label>{t.note}</Label>
					</label>
					{/* Beside the label, not in it: the field's name shouldn't change with every letter. */}
					<span id="note-count" className="pr-1 text-[14px] text-dim tabular-nums">
						{count} / {NOTE_MAX}
					</span>
				</div>
				<textarea
					id="note"
					name="note"
					required
					rows={3}
					onChange={(e) => setCount([...e.currentTarget.value].length)}
					aria-describedby="note-count"
					{...problemProps(problem("note"))}
					className={INPUT}
				/>
			</div>
			<div className="flex flex-wrap items-center justify-between gap-4">
				<Turnstile key={round} locale={locale} />
				<button type="submit" disabled={pending} className="h-button h-lit">
					{pending ? t.signing : t.sign}
				</button>
			</div>
			{code ? (
				<Result id={RESULT} ok={ok}>
					{t.result[code]}
				</Result>
			) : null}
		</form>
	);
}
