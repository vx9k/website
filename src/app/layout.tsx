import { GeistSans } from "geist/font/sans";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
	title: "vx",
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
			</body>
		</html>
	);
}
