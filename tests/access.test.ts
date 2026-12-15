import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { isAdminPath, verifyAccess } from "@/lib/access";

const TEAM = "kptr.cloudflareaccess.com";
const AUD = "test-aud";
const EMAIL = "admin@example.com";

let jwks: ReturnType<typeof createLocalJWKSet>;
let sign: (
	claims: Record<string, unknown>,
	opts?: { exp?: string | number; aud?: string; iss?: string },
) => Promise<string>;

beforeAll(async () => {
	const { publicKey, privateKey } = await generateKeyPair("RS256");
	const jwk = { ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256" };
	jwks = createLocalJWKSet({ keys: [jwk] });
	sign = (claims, opts = {}) =>
		new SignJWT(claims)
			.setProtectedHeader({ alg: "RS256", kid: "k1" })
			.setIssuedAt()
			.setIssuer(opts.iss ?? `https://${TEAM}`)
			.setAudience(opts.aud ?? AUD)
			.setExpirationTime(opts.exp ?? "1h")
			.sign(privateKey);
});

const headers = (token?: string) => new Headers(token ? { "cf-access-jwt-assertion": token } : {});
const opts = () => ({ teamDomain: TEAM, aud: AUD, email: EMAIL, jwks });

describe("verifyAccess", () => {
	it("accepts a valid token for the admin's email", async () => {
		expect(await verifyAccess(headers(await sign({ email: EMAIL })), opts())).toBe(true);
	});

	it("matches the email without regard to case", async () => {
		expect(await verifyAccess(headers(await sign({ email: "Admin@Example.com" })), opts())).toBe(
			true,
		);
	});

	it("rejects a request with no Access JWT", async () => {
		expect(await verifyAccess(headers(), opts())).toBe(false);
	});

	it("rejects a JWT for another email", async () => {
		expect(await verifyAccess(headers(await sign({ email: "someone@example.com" })), opts())).toBe(
			false,
		);
	});

	it("rejects a JWT with no email", async () => {
		expect(await verifyAccess(headers(await sign({})), opts())).toBe(false);
	});

	it("rejects a wrong audience", async () => {
		expect(
			await verifyAccess(headers(await sign({ email: EMAIL }, { aud: "other" })), opts()),
		).toBe(false);
	});

	it("rejects a wrong issuer", async () => {
		expect(
			await verifyAccess(
				headers(await sign({ email: EMAIL }, { iss: "https://evil.cloudflareaccess.com" })),
				opts(),
			),
		).toBe(false);
	});

	it("rejects an expired token", async () => {
		const expired = await sign({ email: EMAIL }, { exp: Math.floor(Date.now() / 1000) - 600 });
		expect(await verifyAccess(headers(expired), opts())).toBe(false);
	});

	it("rejects a token signed by another key", async () => {
		const other = await generateKeyPair("RS256");
		const forged = await new SignJWT({ email: EMAIL })
			.setProtectedHeader({ alg: "RS256", kid: "k1" })
			.setIssuer(`https://${TEAM}`)
			.setAudience(AUD)
			.setExpirationTime("1h")
			.sign(other.privateKey);
		expect(await verifyAccess(headers(forged), opts())).toBe(false);
	});

	it("rejects everything when no admin email is configured", async () => {
		expect(await verifyAccess(headers(await sign({ email: "" })), { ...opts(), email: "" })).toBe(
			false,
		);
	});

	it("rejects garbage", async () => {
		expect(await verifyAccess(headers("not.a.jwt"), opts())).toBe(false);
	});
});

describe("isAdminPath", () => {
	it.each([
		["/admin", true],
		["/admin/", true],
		["/admin/anything", true],
		["/admin.md", true],
		["/ADMIN", true],
		["/%61dmin", true],
		["/administrator", false],
		["/guestbook", false],
		["/", false],
	])("%s → %s", (path, expected) => {
		expect(isAdminPath(path)).toBe(expected);
	});
});
