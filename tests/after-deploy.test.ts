import { describe, expect, it, vi } from "vitest";
import { revalidateAfterDeploy } from "@/lib/after-deploy";
import { createTestKV } from "./helpers/kv";

describe("revalidateAfterDeploy", () => {
	it("revalidates once for each version", async () => {
		const kv = createTestKV();
		const revalidate = vi.fn(async () => {});
		expect(await revalidateAfterDeploy(kv, "v1", revalidate)).toBe("revalidated");
		expect(await revalidateAfterDeploy(kv, "v1", revalidate)).toBe("current");
		expect(revalidate).toHaveBeenCalledTimes(1);
		expect(await revalidateAfterDeploy(kv, "v2", revalidate)).toBe("revalidated");
		expect(revalidate).toHaveBeenCalledTimes(2);
	});

	it("tries again when revalidation failed", async () => {
		const kv = createTestKV();
		const failing = vi.fn(async () => {
			throw new Error("D1 is down");
		});
		await expect(revalidateAfterDeploy(kv, "v1", failing)).rejects.toThrow("D1 is down");
		expect(await revalidateAfterDeploy(kv, "v1", async () => {})).toBe("revalidated");
	});

	it("does nothing where there is no version, as in some local runs", async () => {
		const revalidate = vi.fn(async () => {});
		expect(await revalidateAfterDeploy(createTestKV(), undefined, revalidate)).toBe("current");
		expect(revalidate).not.toHaveBeenCalled();
	});
});
