import type { Metadata, Viewport } from "next";
import { Jacquard_24, Pirata_One, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { site } from "./content";

// Three faces, each with one job, self-hosted by next/font and subset to
// latin. Jacquard 24, blackletter on a pixel grid, sets the mark: "VX" in
// the monolith and on the lintel, and nothing else. Pirata One, a narrow
// modern blackletter, sets the statement and the titles, in sentence case;
// its X never appears, since none of what it sets has one. Space Grotesk
// sets the plates (capitals, wide tracking) and the copy (sentence case)
// at 400 to 500. The fallbacks in globals.css stand in until they load.
const mark = Jacquard_24({ variable: "--font-face-mark", weight: "400", subsets: ["latin"], display: "swap" });
const display = Pirata_One({ variable: "--font-face-display", weight: "400", subsets: ["latin"], display: "swap" });
const text = Space_Grotesk({ variable: "--font-face-text", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s · ${site.name}` },
  description: site.description,
  authors: [{ name: site.name, url: site.github }],
  alternates: { canonical: "/" },
  openGraph: {
    title: site.title,
    description: site.description,
    url: "/",
    siteName: site.name,
    type: "website",
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: site.title, description: site.description },
  formatDetection: { telephone: false, email: false, address: false },
};

// One theme, two inks: the browser chrome takes the limestone of the lintel.
export const viewport: Viewport = {
  themeColor: "#dcd7cd",
  colorScheme: "dark",
};

// The CSP requires Trusted Types for scripts (public/_headers), and Next.js
// loads lazy chunks by setting script.src to a plain string, which that
// blocks. This default policy runs first in <head> and lets through script
// URLs under this site's /_next/static/ and nothing else; it defines no
// HTML or script conversions, so innerHTML and the like stay blocked. It
// returns the URL exactly as given: Turbopack recognises a loaded chunk by
// the script's src attribute, so rewriting it would leave the load waiting.
const trustedTypesPolicy = `(function () {
  var tt = window.trustedTypes;
  if (!tt || !tt.createPolicy) return;
  var allowed = location.origin + "/_next/static/";
  tt.createPolicy("default", {
    createScriptURL: function (url) {
      if (new URL(url, location.href).href.indexOf(allowed) === 0) return url;
      throw new TypeError("Script URL outside /_next/static/: " + url);
    }
  });
})();`;

// Cloudflare Web Analytics: page views and Core Web Vitals, with no cookies
// and nothing stored on the visitor's device. The site's token is public
// (it ends up in the page) but lives in the dashboard, so the build reads
// it from the CF_WEB_ANALYTICS_TOKEN build variable; without it, the page
// carries no beacon. public/_headers allows the beacon's script and the
// address it reports to; it sends CORP headers, so cross-origin isolation
// lets it load.
const analyticsToken = process.env.CF_WEB_ANALYTICS_TOKEN;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-US" dir="ltr" className={`${mark.variable} ${display.variable} ${text.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: trustedTypesPolicy }} />
      </head>
      <body className="min-h-dvh antialiased">
        {/* Out of the layout until it has focus. */}
        <a href="#main" className="skip not-focus:sr-only">
          Skip to content
        </a>
        {children}
        {analyticsToken && (
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: analyticsToken })}
          />
        )}
      </body>
    </html>
  );
}
