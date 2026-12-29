"use client";

import { getMessages, type Locale } from "@/lib/i18n";
import { react, reactionKey, useLive } from "@/lib/live/client";
import { REACTIONS } from "@/lib/live/protocol";
import { BoltIcon, HeartIcon, SmileIcon } from "../icons";

const ICONS = { heart: HeartIcon, smile: SmileIcon, bolt: BoltIcon };

/** The three reactions under a note. They need the live connection, so they come and go with it. */
export function Reactions({ note, locale }: { note: string; locale: Locale }) {
	const t = getMessages(locale).guestbook;
	const { here, reactions, mine } = useLive();
	if (here === null) return <div className="h-9" />;
	return (
		<fieldset className="flex gap-1.5">
			<legend className="sr-only">{t.reactions}</legend>
			{REACTIONS.map((reaction) => {
				const Icon = ICONS[reaction];
				const key = reactionKey(note, reaction);
				const count = reactions.get(key) ?? 0;
				const sent = mine.has(key);
				return (
					<button
						key={reaction}
						type="button"
						aria-pressed={sent}
						onClick={() => react(note, reaction)}
						className={`inline-flex min-h-9 items-center gap-1.5 rounded-item px-3 text-[14px] ${sent ? "h-lit" : "h-plate !bg-high !rounded-item"}`}
					>
						<Icon />
						<span className="sr-only">{t.react[reaction]}</span>
						<span aria-live="polite" className="empty:-ml-1.5">
							{count > 0 ? count : null}
						</span>
					</button>
				);
			})}
		</fieldset>
	);
}
