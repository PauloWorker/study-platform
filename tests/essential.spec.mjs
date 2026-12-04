import { expect, test } from "@playwright/test";

test("cor HEX, paleta nomeada e restauração persistem", async ({ page }) => {
	await page.goto("./#aparencia");
	await page.getByText("Personalizar e restaurar").click();
	const code = page.getByLabel("Código HEX");
	const palette = page.getByRole("combobox", { name: "Paleta", exact: true });
	await code.fill("#xyzxyz");
	await expect(code).toHaveAttribute("aria-invalid", "true");
	await code.fill("#1675d1");
	await expect(code).not.toHaveAttribute("aria-invalid");
	await expect(page.getByLabel("Cor principal")).toHaveValue("#1675d1");
	await page.getByRole("button", { name: "Salvar paleta" }).click();
	await page.getByLabel("Nome da paleta").fill("Minha paleta");
	await page.getByRole("button", { name: "Salvar", exact: true }).click();
	await expect(palette).toHaveValue("saved-0");
	await palette.selectOption({ label: "Floresta" });
	await expect(code).toHaveValue("#36bb93");
	await palette.selectOption({ label: "Minha paleta" });
	await page.getByLabel("Densidade").selectOption("compact");
	await page.getByLabel("Arredondamento").selectOption("round");
	await page.getByLabel("Tamanho do texto").selectOption("extra");
	await page.getByLabel("Efeitos visuais").selectOption("full");
	await page.getByLabel("Prévia visual").selectOption("aero-dark");
	await page.reload();
	await page.getByText("Personalizar e restaurar").click();
	const root = page.locator("html");
	await expect(code).toHaveValue("#1675d1");
	for (const [key, value] of Object.entries({
		theme: "dark",
		preview: "aero-dark",
		density: "compact",
		radius: "round",
		text: "extra",
		effects: "full",
	})) {
		await expect(root).toHaveAttribute(`data-${key}`, value);
	}
	await page.getByRole("button", { name: "Restaurar padrões" }).click();
	await expect(
		page.getByRole("status").filter({ hasText: "Aparência padrão restaurada" }),
	).toBeVisible();
	await page.reload();
	await page.getByText("Personalizar e restaurar").click();
	await expect(root).toHaveAttribute("data-preview", "none");
	await expect(code).toHaveValue("#4f9ff4");
	await expect(
		palette.locator("option").filter({ hasText: "Minha paleta" }),
	).toHaveCount(1);
});

test("navegação recolhível e abertura de atividade via teclado", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto("./");
	const toggle = page.getByRole("button", { name: "Menu de navegação" });
	await expect(toggle).toHaveAttribute("aria-expanded", "true");
	await toggle.press("Enter");
	await expect(page.getByRole("navigation")).toBeHidden();
	await toggle.press("Enter");
	await expect(page.getByRole("navigation")).toBeVisible();
	await page.getByRole("button", { name: "Criar primeiro plano" }).click();
	await page.getByLabel("Nome do plano").fill("Plano de lógica");
	await page
		.getByLabel("Objetivo", { exact: true })
		.fill("Praticar algoritmos");
	await page
		.getByLabel("Primeira atividade (opcional)")
		.fill("Fundamentos de lógica");
	await page.getByRole("button", { name: "Criar plano", exact: true }).click();
	const activity = page
		.locator("#home-primary")
		.getByRole("button", { name: "Iniciar estudo" });
	await activity.press("Enter");
	await expect(
		page.getByRole("heading", { name: "Fundamentos de lógica", level: 1 }),
	).toBeVisible();
	await expect(page.locator("#sidebar")).toBeHidden();
	await page.getByRole("link", { name: "Sair do modo foco" }).press("Enter");
	await expect(
		page.getByRole("button", { name: "Continuar estudo" }),
	).toBeVisible();
	await page.setViewportSize({ width: 320, height: 700 });
	await expect(toggle).toHaveAttribute("aria-expanded", "false");
	await toggle.click();
	await page
		.getByRole("navigation", { name: "Navegação principal" })
		.getByRole("link", { name: "Planejamento" })
		.click();
	await page.getByRole("link", { name: "Metas" }).click();
	await expect(page.locator("#metas")).toBeInViewport();
	await expect(page.locator("#sidebar")).toBeHidden();
});

test("tema automático e movimento reduzido prevalece nos efeitos", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
	await page.goto("./#aparencia");
	await page.getByText("Personalizar e restaurar").click();
	const root = page.locator("html");
	await expect(root).toHaveAttribute("data-theme", "light");
	await page.emulateMedia({ colorScheme: "dark" });
	await expect(root).toHaveAttribute("data-theme", "dark");
	await page.getByLabel("Efeitos visuais").selectOption("full");
	await expect(page.getByRole("button", { name: "Salvar paleta" })).toHaveCSS(
		"transition-duration",
		"0s",
	);
	await page.getByLabel("Efeitos visuais").selectOption("economy");
	await expect(root).toHaveAttribute("data-effects", "economy");
	await expect(page.locator("#aparencia")).toHaveCSS("backdrop-filter", "none");
});
