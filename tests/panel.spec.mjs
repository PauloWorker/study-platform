import { test, expect, devices } from "@playwright/test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const reference = [
	[426, 240],
	[854, 480],
	[1280, 720],
	[1920, 1080],
	[2560, 1440],
	[3840, 2160],
];
const sizes = [
	...reference,
	...reference.map(([w, h]) => [h, w]),
	...[240, 320, 360, 390, 430, 768, 1024].map((w) => [w, 800]),
];
for (const [width, height] of sizes) {
	test(`navegação e reflow em ${width} × ${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto("/");
		for (const name of ["Hoje", "Roteiro", "Aparência"]) {
			const link = page
				.getByRole("navigation")
				.getByRole("link", { name, exact: true });
			await link.click();
			const target = await link.getAttribute("href");
			await expect(page.locator(target)).toBeInViewport();
			expect(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= innerWidth,
				),
			).toBe(true);
		}
	});
}
test("preferência automática, escolha explícita e persistência", async ({
	page,
}) => {
	await page.emulateMedia({ colorScheme: "dark" });
	await page.goto("/");
	const root = page.locator("html");
	await expect(root).toHaveAttribute("data-theme", "dark");
	await page.emulateMedia({ colorScheme: "light" });
	await expect(root).toHaveAttribute("data-theme", "light");
	await page.getByLabel("Tema do painel").selectOption("dark");
	await page.reload();
	await expect(root).toHaveAttribute("data-theme", "dark");
	await page.getByLabel("Tema do painel").selectOption("auto");
	await expect(root).toHaveAttribute("data-theme", "light");
});
test("emulação móvel com toque e alta densidade", async ({ browser }) => {
	const ctx = await browser.newContext({ ...devices["Pixel 7"] });
	const page = await ctx.newPage();
	await page.goto("http://127.0.0.1:4173");
	await page.getByRole("navigation").getByText("Aparência").tap();
	await expect(page.locator("#theme")).toBeInViewport();
	expect(await page.evaluate(() => devicePixelRatio)).toBeGreaterThan(1);
	await ctx.close();
});
test("ampliação e teclado", async ({ page }) => {
	await page.setViewportSize({ width: 640, height: 480 });
	await page.goto("/");
	await page.locator("html").evaluate((el) => {
		el.style.zoom = "2";
	});
	await page.keyboard.press("Tab");
	await expect(page.getByText("Pular para o conteúdo")).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(page.locator("main")).toBeFocused();
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	).toBe(true);
});
for (const theme of ["light", "dark"]) {
	test(`acessibilidade inicial ${theme}`, async ({ page }) => {
		await page.goto("/");
		await page.getByLabel("Tema do painel").selectOption(theme);
		await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
		const violations = await page.evaluate(async () =>
			(await window.axe.run(document)).violations.map((v) => v.id),
		);
		expect(violations).toEqual([]);
	});
}
