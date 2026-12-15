import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

// Content Signals (contentsignals.org), vx's choice: search and AI answers yes, training no.
const ROBOTS = `User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /
Disallow: /admin

Sitemap: ${SITE_URL}/sitemap.xml
`;

export function GET() {
	return new Response(ROBOTS, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
