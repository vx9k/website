export type SignState = { state: "idle" | "published" | "held" | "error"; message?: string };

export const HELD_MESSAGE = "Thanks. Your note is waiting for a quick look and will appear soon.";
export const PUBLISHED_MESSAGE = "Thanks. Your note is in the guestbook.";
export const NOT_HUMAN_MESSAGE = "Couldn't confirm you're human. Try again.";
export const FAILED_MESSAGE =
	"Something went wrong and your note wasn't saved. Try again in a moment.";
