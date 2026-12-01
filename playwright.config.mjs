import { defineConfig } from "@playwright/test";

export default defineConfig({
	testDir: "tests",
	testMatch: "**/*.spec.mjs",
	workers: 2,
	use: { baseURL: "http://127.0.0.1:4173" },
	projects: [
		{
			name: "chromium",
			use: {
				browserName: "chromium",
				launchOptions: { executablePath: process.env.CHROMIUM_PATH },
			},
		},
		...["firefox", "webkit"].map((browserName) => ({
			name: browserName,
			testMatch: "**/essential.spec.mjs",
			use: { browserName },
		})),
	],
	webServer: {
		command: "npm start",
		url: "http://127.0.0.1:4173",
		reuseExistingServer: false,
	},
});
