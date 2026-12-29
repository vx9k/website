import { defineConfig, devices } from "@playwright/test";

// Runs against the built Worker (`pnpm build` first), served by wrangler with
// local bindings and the test values in .dev.vars.
export default defineConfig({
	testDir: "e2e",
	globalSetup: "./e2e/setup.ts",
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	reporter: process.env.CI ? "github" : "list",
	use: { baseURL: "http://127.0.0.1:8787" },
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: "pnpm wrangler dev --local --port 8787 --ip 127.0.0.1",
		url: "http://127.0.0.1:8787",
		reuseExistingServer: !process.env.CI,
		timeout: 120_000,
	},
});
