import { readFileSync } from "node:fs";
import type { FullConfig } from "@playwright/test";

/**
 * Pages from the build have no figures or notes. This re-renders them with the seeded
 * ones, as the Worker does after a deploy, and waits until they show.
 */
export default async function setup(config: FullConfig) {
	const base = config.projects[0]?.use.baseURL ?? "";
	const secret = /^REVALIDATE_SECRET=(.+)$/m.exec(readFileSync(".dev.vars", "utf8"))?.[1];
	const response = await fetch(`${base}/api/revalidate`, {
		method: "POST",
		headers: { authorization: `Bearer ${secret}` },
	});
	if (!response.ok) throw new Error(`Revalidation answered ${response.status}`);
	for (let i = 0; i < 40; i++) {
		const [home, guestbook] = await Promise.all(
			["/", "/guestbook"].map(async (path) => (await fetch(base + path)).text()),
		);
		if (home?.includes("commits by me") && guestbook?.includes("Bruno")) return;
		await new Promise((resolve) => setTimeout(resolve, 250));
	}
	throw new Error("The seeded figures and notes never reached the pages");
}
