"use client";

import { useActionState, useState } from "react";
import { signGuestbook } from "@/app/guestbook/actions";
import type { SignState } from "@/app/guestbook/state";
import { NOTE_MAX } from "@/lib/notes";
import { TURNSTILE_SITE_KEY } from "@/lib/turnstile-site-key";

const label = "text-muted text-xs";
const input =
	"border border-line-strong bg-transparent px-2.5 py-2 text-fg placeholder:text-muted focus-visible:border-fg";

/**
 * The signing form. It posts to a server action, so it works without JavaScript apart
 * from Turnstile, whose widget fills in `cf-turnstile-response`.
 */
export function GuestbookForm() {
	const [result, action, pending] = useActionState<SignState, FormData>(signGuestbook, {
		state: "idle",
	});
	const [count, setCount] = useState(0);
	const done = result.state === "published" || result.state === "held";

	return (
		<form
			action={action}
			onReset={() => {
				// React resets the form after a successful action; the used token must go too.
				setCount(0);
				(window as { turnstile?: { reset: () => void } }).turnstile?.reset();
			}}
			className="flex flex-col gap-3"
			aria-describedby={result.message ? "sign-result" : undefined}
		>
			<div className="grid gap-3 sm:grid-cols-2">
				<label className="flex flex-col gap-1">
					<span className={label}>Name</span>
					<input name="name" required autoComplete="name" className={input} />
				</label>
				<label className="flex flex-col gap-1">
					<span className={label}>Website (optional, https only)</span>
					<input
						name="website"
						type="url"
						pattern="https://.*"
						autoComplete="url"
						placeholder="https://"
						className={input}
					/>
				</label>
			</div>
			<label className="flex flex-col gap-1">
				<span className={label}>Note</span>
				<textarea
					name="note"
					required
					rows={3}
					aria-describedby="note-count"
					onChange={(e) => setCount([...e.currentTarget.value].length)}
					className={`${input} resize-y`}
				/>
			</label>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div
					className="cf-turnstile min-h-[65px]"
					data-sitekey={TURNSTILE_SITE_KEY}
					data-theme="dark"
				/>
				<p id="note-count" className="text-muted text-xs">
					{count} / {NOTE_MAX}
				</p>
			</div>
			<div>
				<button
					type="submit"
					disabled={pending}
					className="min-h-6 bg-fg px-3.5 py-1.5 font-medium text-bg text-xs disabled:opacity-60"
				>
					{pending ? "Signing" : "Sign"}
				</button>
			</div>
			{result.message ? (
				<p
					id="sign-result"
					role={result.state === "error" ? "alert" : "status"}
					className={done ? "border border-line-strong px-3 py-2.5" : "text-flag"}
				>
					{result.message}
				</p>
			) : null}
		</form>
	);
}
