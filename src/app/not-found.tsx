import type { Metadata } from "next";
import Frame from "@/components/site/Frame";

export const metadata: Metadata = { title: "Page not found" };

// Exported as 404.html, which Cloudflare serves with a 404 status for any
// path that isn't a file (not_found_handling in wrangler.jsonc). The same
// scene, with a smaller block: a blank wall that says what happened.
export default function NotFound() {
  return (
    <Frame>
      <div className="block block-small">
        <div className="wall">
          <h1 className="inscription">404</h1>
          <p className="notice">
            There’s no page at this address.{" "}
            <a href="/" className="link">
              Back to the home page
            </a>
            .
          </p>
        </div>
      </div>
    </Frame>
  );
}
