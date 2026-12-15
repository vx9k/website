import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	reactCompiler: true,
};

export default nextConfig;

// Gives `next dev` local copies of the Worker's bindings (KV, D1...). Only in dev:
// a production build must not start it. Remote bindings stay off so nothing local
// needs a Cloudflare login; Workers AI is then unavailable, and the guestbook
// holds notes it can't check, as it would in production.
if (process.env.NODE_ENV === "development") {
	initOpenNextCloudflareForDev({ remoteBindings: false });
}
