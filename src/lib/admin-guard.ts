import { verifyAccess } from "./access";

/** The admin check with the app's settings: Access team, this app's AUD, and vx's email. */
export function isAdmin(headers: Headers, env: CloudflareEnv): Promise<boolean> {
	return verifyAccess(headers, {
		teamDomain: env.ACCESS_TEAM_DOMAIN,
		aud: env.ACCESS_AUD,
		email: env.ADMIN_EMAIL,
	});
}
