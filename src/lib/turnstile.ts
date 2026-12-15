const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
// Turnstile tokens are at most 2048 characters.
const MAX_TOKEN = 2048;

/** Asks Cloudflare whether a Turnstile token is valid. Any failure counts as "no". */
export async function verifyTurnstile(
	secret: string,
	token: string,
	fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
	if (!token || token.length > MAX_TOKEN) return false;
	const body = new FormData();
	body.append("secret", secret);
	body.append("response", token);
	try {
		const res = await fetchImpl(SITEVERIFY, { method: "POST", body });
		if (!res.ok) return false;
		const outcome = (await res.json()) as { success?: unknown };
		return outcome.success === true;
	} catch (error) {
		console.error("Turnstile siteverify failed", error);
		return false;
	}
}
