import type { Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { ANALYTICS_TOKEN } from "@/lib/analytics";
import { getMessages, type Locale } from "@/lib/i18n";
import { THEME_SCRIPT } from "@/lib/theme-script";
import "@/app/globals.css";

const inter = localFont({
	src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
	variable: "--font-inter",
	weight: "100 900",
	display: "swap",
});

export const viewport: Viewport = {
	colorScheme: "dark light",
	themeColor: [
		{ media: "(prefers-color-scheme: light)", color: "#e9eef2" },
		{ media: "(prefers-color-scheme: dark)", color: "#0f1317" },
	],
};

/** The document around every page. Each language has its own, for `<html lang>`. */
export function Document({ locale, children }: { locale: Locale; children: ReactNode }) {
	return (
		// The theme script sets an attribute on <html> before React sees it.
		<html lang={locale} className={inter.variable} suppressHydrationWarning>
			{/* biome-ignore lint/style/noHeadElement: next/head is for the Pages Router. */}
			<head>
				{/* The Worker adds this response's nonce to every script. */}
				{/* biome-ignore lint/security/noDangerouslySetInnerHtml: a constant from this repo. */}
				<script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} suppressHydrationWarning />
			</head>
			<body className="h-page antialiased">
				<a
					href="#main"
					className="h-button h-lit sr-only focus:not-sr-only focus:!fixed focus:!px-5 focus:top-3 focus:left-3 focus:z-20 focus:!min-h-11"
				>
					{getMessages(locale).skip}
				</a>
				{children}
				{ANALYTICS_TOKEN ? (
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
