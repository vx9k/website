import type { ContactProblem } from "@/lib/contact";
import type { NoteProblem } from "@/lib/notes";

/** What a form's action answers. The form turns the code into words in its language. */
export type FormState<Code extends string> = { code?: Code };

export type SignState = FormState<"published" | "held" | "human" | "failed" | NoteProblem>;
export type ContactState = FormState<"sent" | "full" | "human" | "failed" | ContactProblem>;
