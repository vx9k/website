"use client";

import Link from "next/link";
import {
	lazy,
	type MouseEvent,
	Suspense,
	useEffect,
	useEffectEvent,
	useRef,
	useState,
} from "react";
import { getMessages, type Locale, localePath } from "@/lib/i18n";
import { CloseIcon, SearchIcon } from "../icons";

// Fetched when the dialog first opens; most visits never do.
const SearchPanel = lazy(() => import("./search-panel"));

/** Leads to /search, and once the page is live opens the same thing in a dialog instead. */
export function SearchButton({ locale, className }: { locale: Locale; className: string }) {
	const t = getMessages(locale);
	const dialog = useRef<HTMLDialogElement>(null);
	const [opened, setOpened] = useState(false);

	const open = () => {
		setOpened(true);
		dialog.current?.showModal();
		// The first time the field isn't there yet; the panel focuses it when it is.
		dialog.current?.querySelector("input")?.focus();
	};
	const close = () => dialog.current?.close();
	const click = (event: MouseEvent) => {
		// A new tab, a new window: let the link be a link.
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		open();
	};

	const toggle = useEffectEvent(() => (dialog.current?.open ? close() : open()));
	useEffect(() => {
		const shortcut = (event: KeyboardEvent) => {
			if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
			if (event.shiftKey || event.altKey) return;
			event.preventDefault();
			toggle();
		};
		document.addEventListener("keydown", shortcut);
		return () => document.removeEventListener("keydown", shortcut);
	}, []);

	return (
		<>
			<Link
				href={localePath(locale, "/search")}
				prefetch={false}
				onClick={click}
				aria-keyshortcuts="Control+K Meta+K"
				className={className}
			>
				<SearchIcon />
				<span className="sr-only">{t.nav.search}</span>
			</Link>
			<dialog
				ref={dialog}
				closedby="any"
				aria-label={t.search.title}
				className="search h-plate fixed mx-auto mt-[min(12vh,96px)] mb-4 max-h-[80vh] w-[min(640px,100%-24px)] !rounded-window !bg-high text-fg"
			>
				<div className="max-h-[80vh] overflow-y-auto p-4 sm:p-5">
					<div className="mb-3 flex items-center justify-between pl-1">
						<p className="font-semibold text-[17px]">{t.search.title}</p>
						<button
							type="button"
							onClick={close}
							className="grid size-9 place-items-center rounded-item hover:bg-chosen hover:text-on-chosen"
						>
							<CloseIcon />
							<span className="sr-only">{t.search.close}</span>
						</button>
					</div>
					{opened ? (
						<Suspense fallback={<div className="h-12" />}>
							<SearchPanel locale={locale} onFollow={close} focus />
						</Suspense>
					) : null}
				</div>
			</dialog>
		</>
	);
}
