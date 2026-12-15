"use client";

import type { ImageLoaderProps } from "next/image";

/**
 * Resizes every next/image through Cloudflare's image transformations on the zone
 * (free up to 5,000 unique transformations a month). `next dev` has no
 * /cdn-cgi/image, so there the original file is served.
 */
export default function imageLoader({ src, width, quality }: ImageLoaderProps): string {
	if (process.env.NODE_ENV === "development") return src;
	const path = src.startsWith("/") ? src.slice(1) : src;
	return `/cdn-cgi/image/width=${width},quality=${quality ?? 75},format=auto/${path}`;
}
