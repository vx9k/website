"use client";

import { getMessages, type Locale } from "@/lib/i18n";
import { useLive } from "@/lib/live/client";

/** `3 people here now`: how many pages of the site are open and in view. */
export function Presence({ locale }: { locale: Locale }) {
	const { here } = useLive();
	return here === null ? null : getMessages(locale).footer.here(here);
}
