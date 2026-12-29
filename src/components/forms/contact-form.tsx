"use client";

import { contactVx } from "@/actions/contact";
import { CONTACT_NAME_MAX, MESSAGE_MAX } from "@/lib/contact";
import { getMessages, type Locale } from "@/lib/i18n";
import { INPUT, Label, problemProps, Result, TextField } from "./field";
import { Turnstile } from "./turnstile";
import { useForm } from "./use-form";

const DONE = ["sent"] as const;
const RESULT = "contact-result";

export function ContactForm({ locale }: { locale: Locale }) {
	const t = getMessages(locale).contact;
	const { code, ok, pending, round, form } = useForm(contactVx, DONE);
	const problem = (field: string) => ({ invalid: code === field, describedBy: RESULT });

	return (
		<form {...form} className="h-plate grid gap-5 p-5 sm:p-7">
			<fieldset>
				<legend className="mb-1.5 pl-1 text-[14px] text-dim">{t.kind}</legend>
				<div className="seg">
					<label>
						<input type="radio" name="kind" value="job" required defaultChecked />
						<span>{t.job}</span>
					</label>
					<label>
						<input type="radio" name="kind" value="contract" required />
						<span>{t.contract}</span>
					</label>
				</div>
			</fieldset>
			<div className="grid gap-5 sm:grid-cols-2">
				<TextField
					label={t.name}
					name="name"
					required
					maxLength={CONTACT_NAME_MAX}
					autoComplete="name"
					problem={problem("name")}
				/>
				<TextField
					label={t.email}
					name="email"
					type="email"
					required
					autoComplete="email"
					problem={problem("email")}
				/>
			</div>
			<label className="grid gap-1.5">
				<Label>{t.message}</Label>
				<textarea
					name="message"
					required
					rows={7}
					maxLength={MESSAGE_MAX}
					{...problemProps(problem("message"))}
					className={INPUT}
				/>
			</label>
			<div className="flex flex-wrap items-center justify-between gap-4">
				<Turnstile key={round} locale={locale} />
				<button type="submit" disabled={pending} className="h-button h-lit">
					{pending ? t.sending : t.send}
				</button>
			</div>
			{code ? (
				<Result id={RESULT} ok={ok}>
					{t.result[code]}
				</Result>
			) : null}
			<p className="text-[14px] text-dim">{t.privacy}</p>
		</form>
	);
}
