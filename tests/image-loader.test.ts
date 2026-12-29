import { afterEach, describe, expect, it, vi } from "vitest";
import imageLoader from "@/lib/image-loader";

describe("imageLoader", () => {
	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it("routes images through Cloudflare's resizing with width and quality", () => {
		expect(imageLoader({ src: "/art/hemalith-night.webp", width: 1200, quality: 80 })).toBe(
			"/cdn-cgi/image/width=1200,quality=80,format=auto/art/hemalith-night.webp",
		);
	});

	it("uses quality 75 when none is given", () => {
		expect(imageLoader({ src: "/art/wt-nix-day.webp", width: 640 })).toBe(
			"/cdn-cgi/image/width=640,quality=75,format=auto/art/wt-nix-day.webp",
		);
	});

	it("serves the original file in development, where /cdn-cgi/image doesn't exist", () => {
		vi.stubEnv("NODE_ENV", "development");
		expect(imageLoader({ src: "/art/hemalith-night.webp", width: 1200 })).toBe(
			"/art/hemalith-night.webp",
		);
	});
});
