import {
	type FormEvent,
	startTransition,
	useActionState,
	useEffect,
	useRef,
	useState,
} from "react";
import type { FormState } from "@/actions/state";

/**
 * A form around a server action. React would empty the form after every answer, also one
 * that asks for a correction; this empties it only when the answer is one of `done`.
 * `round` counts the answers, for the parts that must start over after each.
 */
export function useForm<Code extends string>(
	action: (prev: FormState<Code>, form: FormData) => Promise<FormState<Code>>,
	done: readonly Code[],
) {
	const [result, dispatch, pending] = useActionState<FormState<Code>, FormData>(
		action as (prev: Awaited<FormState<Code>>, form: FormData) => Promise<FormState<Code>>,
		{},
	);
	const ref = useRef<HTMLFormElement>(null);
	const [answered, setAnswered] = useState(result);
	const [round, setRound] = useState(0);
	if (answered !== result) {
		setAnswered(result);
		setRound(round + 1);
	}
	const { code } = result;
	const ok = code !== undefined && done.includes(code);

	useEffect(() => {
		if (result.code !== undefined && done.includes(result.code)) ref.current?.reset();
	}, [result, done]);

	const onSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		startTransition(() => dispatch(form));
	};
	return {
		code: pending ? undefined : code,
		ok,
		pending,
		round,
		form: { ref, action: dispatch, onSubmit },
	};
}
