import { afterEach, describe, expect, it, vi } from "vitest";
import imageLoader from "@/lib/image-loader";

describe("imageLoader", () => {
	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it("routes images through Cloudflare's resizing with width and quality", () => {
		expect(imageLoader({ src: "/work/hemalith/banner.png", width: 1200, quality: 80 })).toBe(
			"/cdn-cgi/image/width=1200,quality=80,format=auto/work/hemalith/banner.png",
		);
	});

	it("uses quality 75 when none is given", () => {
		expect(imageLoader({ src: "/work/wt-nix/banner.png", width: 640 })).toBe(
			"/cdn-cgi/image/width=640,quality=75,format=auto/work/wt-nix/banner.png",
		);
	});

	it("serves the original file in development, where /cdn-cgi/image doesn't exist", () => {
		vi.stubEnv("NODE_ENV", "development");
		expect(imageLoader({ src: "/work/hemalith/banner.png", width: 1200 })).toBe(
			"/work/hemalith/banner.png",
		);
	});
});
