import type { Metadata } from "next";
import Frame from "@/components/site/Frame";

export const metadata: Metadata = { title: "Page not found" };

// Exported as 404.html, which Cloudflare serves with a 404 status for any
// path that isn't a file (not_found_handling in wrangler.jsonc). The same
// facade, the monolith saying what happened.
export default function NotFound() {
  return (
    <Frame>
      <section className="monolith">
        <h1 className="monolith-name xerox">404</h1>
        <p className="statement">
          There’s no page at this address.{" "}
          <a href="/" className="link">
            Back to the home page
          </a>
          .
        </p>
      </section>
    </Frame>
  );
}
