import { defineConfig } from "@playwright/test";
export default defineConfig({
	testDir: "tests",
	testMatch: "**/*.spec.mjs",
	workers: 2,
	use: {
		baseURL: "http://127.0.0.1:4173",
		launchOptions: { executablePath: process.env.CHROMIUM_PATH },
	},
	webServer: {
		command: "npm start",
		url: "http://127.0.0.1:4173",
		reuseExistingServer: false,
	},
});
