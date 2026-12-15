"use client";

import { useEffect, useState } from "react";

/**
 * Counts this page view and shows the site's total. It runs after load, in the browser,
 * so cached pages stay cached; it keeps nothing on the visitor's device.
 */
export function ViewBeacon() {
	const [total, setTotal] = useState<number | null>(null);

	useEffect(() => {
		const body = new Blob([JSON.stringify({ path: location.pathname })], {
			type: "application/json",
		});
		navigator.sendBeacon("/api/views", body);
		fetch("/api/views", { cache: "no-store" })
			.then(
				(res): Promise<{ total?: unknown } | null> => (res.ok ? res.json() : Promise.resolve(null)),
			)
			.then((data) => {
				if (typeof data?.total === "number") setTotal(data.total);
			})
			.catch(() => {});
	}, []);

	if (total === null) return null;
	return (
		<>
			<span aria-hidden="true">◉</span> {total.toLocaleString("en")}{" "}
			{total === 1 ? "view" : "views"}
		</>
	);
}
