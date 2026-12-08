import type { Metadata } from "next";
import Frame from "@/components/site/Frame";

export const metadata: Metadata = { title: "Page not found" };

// Exported as 404.html, which Cloudflare serves with a 404 status for any
// path that isn't a file (not_found_handling in wrangler.jsonc). The same
// frame as the home page, the beam saying what happened.
export default function NotFound() {
  return (
    <Frame>
      <section className="beam-slab">
        <h1 className="beam">
          <span className="beam-name">404</span> <span className="beam-role">Page not found</span>
        </h1>
      </section>
      <p className="lede-slab">
        There’s no page at this address. The link may be old, or the URL may have a typo.{" "}
        <a href="/" className="link">
          Back to the home page
        </a>
        .
      </p>
    </Frame>
  );
}
