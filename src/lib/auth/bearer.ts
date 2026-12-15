const encoder = new TextEncoder();

/** Compares in time that depends only on the length, so the secret can't be guessed byte by byte. */
function equal(a: string, b: string): boolean {
	const x = encoder.encode(a);
	const y = encoder.encode(b);
	let diff = x.length ^ y.length;
	for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
	return diff === 0;
}

/** True when the request carries `Authorization: Bearer <secret>` and a secret is set. */
export function isAuthorized(request: Request, secret: string | undefined): boolean {
	if (!secret) return false;
	const header = request.headers.get("authorization") ?? "";
	if (!header.startsWith("Bearer ")) return false;
	return equal(header.slice("Bearer ".length), secret);
}
