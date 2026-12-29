import type { ComponentProps, ReactNode } from "react";

export const INPUT = "h-groove h-field aria-invalid:outline-2 aria-invalid:outline-danger";

type Problem = { invalid: boolean; describedBy: string };

/** What a field needs to point at the form's answer when it's the one to correct. */
export const problemProps = ({ invalid, describedBy }: Problem) =>
	invalid ? { "aria-invalid": true, "aria-describedby": describedBy } : {};

export function Label({ children }: { children: ReactNode }) {
	return <span className="pl-1 text-[14px] text-dim">{children}</span>;
}

export function TextField({
	label,
	problem,
	...input
}: { label: string; problem: Problem } & ComponentProps<"input">) {
	return (
		<label className="grid gap-1.5">
			<Label>{label}</Label>
			<input {...input} {...problemProps(problem)} className={INPUT} />
		</label>
	);
}

/** The form's answer: a problem in red, or that it worked. */
export function Result({ id, ok, children }: { id: string; ok: boolean; children: ReactNode }) {
	return (
		<p id={id} role={ok ? "status" : "alert"} className={ok ? "font-medium" : "text-danger"}>
			{children}
		</p>
	);
}
