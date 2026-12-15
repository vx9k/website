import { unstable_cache } from "next/cache";
import { runtimeEnv } from "./env";
import { countByStatus, GUESTBOOK_TAG, listPublished, type PublishedNote } from "./notes";

export type GuestbookData = { notes: PublishedNote[]; published: number; renderedAt: string };

/** The published notes, cached under the `guestbook` tag; signing or moderating revalidates it. */
export const getGuestbook = unstable_cache(
	async (): Promise<GuestbookData | null> => {
		try {
			const env = await runtimeEnv();
			if (!env) return null;
			const [notes, counts] = await Promise.all([listPublished(env.DB), countByStatus(env.DB)]);
			return { notes, published: counts.published, renderedAt: new Date().toISOString() };
		} catch (error) {
			console.error("Couldn't read the guestbook", error);
			return null;
		}
	},
	["guestbook"],
	{ tags: [GUESTBOOK_TAG] },
);
