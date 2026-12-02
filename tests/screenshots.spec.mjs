import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";

for (const [name, width, height, theme, preview] of [
	["desktop-escuro", 1440, 960, "dark", "none"],
	["celular-claro", 390, 844, "light", "none"],
	["tablet-aero-light", 854, 720, "light", "aero-light"],
	["desktop-aero-dark", 1440, 920, "dark", "aero-dark"],
	["240p", 426, 240, "dark", "none"],
]) {
	test(`captura ${name}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.addInitScript(
			({ mode, preview }) =>
				localStorage.setItem(
					"study.appearance",
					JSON.stringify({ mode, preview }),
				),
			{ mode: theme, preview },
		);
		await page.goto("./");
		await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
		await expect(page.locator("html")).toHaveAttribute("data-preview", preview);
		await mkdir("test-results/capturas", { recursive: true });
		await page.screenshot({
			path: `test-results/capturas/${name}.png`,
			fullPage: name === "celular-claro",
			animations: "disabled",
		});
	});
}
