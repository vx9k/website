import { GeistSans } from "geist/font/sans";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ANALYTICS_TOKEN } from "@/lib/analytics";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
	metadataBase: new URL(SITE_URL),
	title: { default: "vx", template: "%s · vx" },
	// Factual until vx writes the home line, which will take its place.
	description:
		"The personal site of vx: public projects with figures from GitHub, and a guestbook.",
	openGraph: {
		siteName: "kthread.dev",
		type: "website",
		// Rendered at build time by scripts/share-images.mjs.
		images: [{ url: "/og/home.png", width: 1200, height: 630, alt: "vx, kthread.dev" }],
	},
	twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en" className={GeistSans.variable}>
			<body className="antialiased">
				<a
					href="#main"
					className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-10 focus:bg-fg focus:px-3 focus:py-1.5 focus:text-bg"
				>
					Skip to content
				</a>
				{children}
				{ANALYTICS_TOKEN ? (
					// The Worker adds this response's nonce to it.
					<script
						defer
						src="https://static.cloudflareinsights.com/beacon.min.js"
						data-cf-beacon={JSON.stringify({ token: ANALYTICS_TOKEN })}
					/>
				) : null}
			</body>
		</html>
	);
}
