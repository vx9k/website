import { createRemoteJWKSet, type JWTVerifyGetKey, jwtVerify } from "jose";

// One key set per team domain, kept for the isolate's life (jose caches the keys).
const remoteSets = new Map<string, JWTVerifyGetKey>();
function remoteJwks(teamDomain: string): JWTVerifyGetKey {
	let set = remoteSets.get(teamDomain);
	if (!set) {
		set = createRemoteJWKSet(new URL(`https://${teamDomain}/cdn-cgi/access/certs`));
		remoteSets.set(teamDomain, set);
	}
	return set;
}

/**
 * True when the request carries a Cloudflare Access JWT for this app (`aud`), issued by
 * vx's team, for the admin's email. Access sits in front of /admin already; this is
 * the second lock, for any request that reaches the Worker some other way.
 */
export async function verifyAccess(
	headers: Headers,
	opts: { teamDomain: string; aud: string; email: string; jwks?: JWTVerifyGetKey },
): Promise<boolean> {
	const token = headers.get("cf-access-jwt-assertion");
	if (!token || !opts.email || !opts.aud || !opts.teamDomain) return false;
	try {
		const { payload } = await jwtVerify(token, opts.jwks ?? remoteJwks(opts.teamDomain), {
			issuer: `https://${opts.teamDomain}`,
			audience: opts.aud,
			algorithms: ["RS256"],
		});
		return (
			typeof payload.email === "string" && payload.email.toLowerCase() === opts.email.toLowerCase()
		);
	} catch {
		return false;
	}
}

/** Whether a URL path belongs to the admin area, however it is spelled. */
export function isAdminPath(pathname: string): boolean {
	let path = pathname;
	try {
		path = decodeURIComponent(pathname);
	} catch {}
	return /^\/admin(?:[/.]|$)/i.test(path);
}
