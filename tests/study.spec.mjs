import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

async function route(page, destination) {
	await page.evaluate((hash) => {
		location.hash = hash;
	}, `/${destination}`);
	await expect(page.locator("html")).toHaveAttribute(
		"data-page",
		destination.split("/")[0],
	);
}

async function selectTrail(page, title) {
	if (await page.getByText(`Trilha · ${title}`, { exact: true }).isVisible())
		return;
	await route(page, "estudos");
	await page
		.locator("#plans")
		.getByRole("link", { name: /Tecnologia da Informação/ })
		.click();
	await page
		.locator("#plans")
		.getByRole("link", { name: new RegExp(title) })
		.first()
		.click();
}

async function manage(page, title) {
	await selectTrail(page, title);
	const branch = page
		.locator("#plans")
		.getByText(`Trilha · ${title}`, { exact: true })
		.locator("..");
	if (
		!(await branch
			.locator("summary")
			.first()
			.evaluate((summary) => summary.parentElement.open))
	)
		await branch.locator("summary").first().click();
	const tools = branch
		.locator(":scope > details")
		.filter({ has: page.getByText("Gerenciar", { exact: true }) });
	if (!(await tools.evaluate((details) => details.open)))
		await tools.locator("summary").click();
}

async function newPlan(
	page,
	title = "Plano teste",
	activity = "Ler sobre Git",
) {
	await route(page, "estudos");
	await page.getByRole("button", { name: "Novo plano", exact: true }).click();
	const dialog = page.getByRole("dialog");
	await dialog.getByLabel("Nome do plano").fill(title);
	await dialog
		.getByLabel("Objetivo", { exact: true })
		.fill("Aprender os fundamentos");
	await dialog.getByLabel("Primeira atividade (opcional)").fill(activity);
	await dialog
		.getByRole("button", { name: "Criar plano", exact: true })
		.click();
	await expect(dialog).toBeHidden();
}

test("planejamento rápido, sessão persistente, Kanban e histórico em 240 CSS px", async ({
	page,
}) => {
	await page.setViewportSize({ width: 240, height: 700 });
	await page.goto("./");
	await expect(
		page.getByRole("button", { name: "Criar primeiro plano" }),
	).toBeVisible();
	await newPlan(page);
	await route(page, "inicio");
	const rec = page.locator("#home-primary");
	await expect(
		rec.getByRole("heading", { name: "Ler sobre Git" }),
	).toBeVisible();
	await rec.getByRole("button", { name: "Iniciar estudo" }).click();
	await page.getByRole("button", { name: "Pausar", exact: true }).click();
	await expect(
		page.getByRole("link", { name: /Sessão pausada/ }),
	).toBeVisible();
	await page.reload();
	await expect(
		page.getByRole("link", { name: /Sessão pausada/ }),
	).toBeVisible();
	await page.getByRole("button", { name: "Retomar", exact: true }).click();
	await page.getByRole("button", { name: "Finalizar sessão" }).click();
	await expect(page.locator("#session")).toBeHidden();
	await route(page, "planejamento/kanban");
	await page.getByLabel("Estado no quadro").selectOption("doing");
	await page.getByLabel("Mover Ler sobre Git").selectOption("done");
	await page.getByLabel("Estado no quadro").selectOption("done");
	await expect(
		page
			.getByRole("region", { name: "Concluído", exact: true })
			.getByText("Ler sobre Git"),
	).toBeVisible();
	await route(page, "progresso");
	await expect(page.locator("#stats")).toContainText("1 conclusões únicas");
	await route(page, "inicio");
	await expect(rec.getByText("Nenhuma atividade elegível")).toBeVisible();
	await route(page, "planejamento/metas");
	await page.getByRole("button", { name: "Nova meta", exact: true }).click();
	await page.getByLabel("Nome da meta").fill("Concluir uma atividade");
	await page.getByLabel("Medida").selectOption("Atividades");
	await page.getByLabel("Quantidade", { exact: true }).fill("1");
	await page.getByRole("button", { name: "Salvar meta" }).click();
	await expect(
		page.getByRole("progressbar", { name: "Concluir uma atividade" }),
	).toHaveAttribute("value", "1");
	await route(page, "planejamento/calendario");
	await page.getByRole("button", { name: "Ver todas as datas" }).click();
	await expect(page.locator("#schedule")).toContainText("Plano teste");
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	).toBe(true);
});

test("editar, duplicar, excluir com confirmação e recuperar backup", async ({
	page,
}) => {
	await page.goto("./");
	await newPlan(page);
	await manage(page, "Plano teste");
	await page
		.getByRole("button", { name: "Editar Plano teste", exact: true })
		.click();
	const dialog = page.getByRole("dialog");
	await dialog.getByLabel("Título").fill("Plano ajustado");
	await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
	await expect(page.locator("#plans")).toContainText("Trilha · Plano ajustado");
	await manage(page, "Plano ajustado");
	await page
		.getByRole("button", { name: "Duplicar Plano ajustado", exact: true })
		.click();
	await route(page, "estudos");
	await page
		.locator("#plans")
		.getByRole("link", { name: /Tecnologia da Informação/ })
		.click();
	await expect(page.locator("#plans")).toContainText("Plano ajustado (cópia)");
	await route(page, "configuracoes/dados");
	const downloadPromise = page.waitForEvent("download");
	await page.getByRole("button", { name: "Exportar backup" }).click();
	const backup = await readFile(await (await downloadPromise).path());
	await route(page, "estudos");
	await manage(page, "Plano ajustado");
	await page
		.getByRole("button", { name: "Excluir Plano ajustado", exact: true })
		.click();
	await dialog.getByRole("button", { name: "Cancelar" }).click();
	await expect(
		page.getByRole("button", { name: "Excluir Plano ajustado", exact: true }),
	).toBeVisible();
	await page
		.getByRole("button", { name: "Excluir Plano ajustado", exact: true })
		.click();
	await dialog.getByRole("button", { name: "Confirmar" }).click();
	await expect(
		page
			.locator("#plans")
			.getByText("Trilha · Plano ajustado", { exact: true }),
	).toHaveCount(0);
	await route(page, "configuracoes/dados");
	const file = page.getByLabel("Importar backup JSON");
	await file.setInputFiles({
		name: "inválido.json",
		mimeType: "application/json",
		buffer: Buffer.from('{"version":2}'),
	});
	await expect(page.locator("#study-message")).toContainText("incompatível");
	await file.setInputFiles({
		name: "backup.json",
		mimeType: "application/json",
		buffer: backup,
	});
	await expect(dialog.getByText(/substituirá todos/)).toBeVisible();
	await dialog.getByRole("button", { name: "Confirmar" }).click();
	await expect(page.locator("#study-message")).toContainText(
		"Backup importado",
	);
	await page.reload();
	await route(page, "estudos");
	await page
		.locator("#plans")
		.getByRole("link", { name: /Tecnologia da Informação/ })
		.click();
	await expect(
		page.locator("#plans").getByText("Plano ajustado", { exact: true }),
	).toHaveCount(1);
});

test("falha de gravação mantém dados anteriores e informa o erro", async ({
	page,
}) => {
	await page.goto("./");
	await newPlan(page, "Plano preservado", "Atividade original");
	await page.evaluate(() => {
		IDBObjectStore.prototype.put = () => {
			throw new DOMException("Espaço insuficiente", "QuotaExceededError");
		};
	});
	await page.getByRole("button", { name: "Novo plano", exact: true }).click();
	const dialog = page.getByRole("dialog");
	await dialog.getByLabel("Nome do plano").fill("Plano rejeitado");
	await dialog.getByLabel("Objetivo", { exact: true }).fill("Objetivo");
	await dialog
		.getByRole("button", { name: "Criar plano", exact: true })
		.click();
	await expect(dialog.getByRole("alert")).toContainText("Espaço insuficiente");
	await page.reload();
	await route(page, "estudos");
	await page
		.locator("#plans")
		.getByRole("link", { name: /Tecnologia da Informação/ })
		.click();
	await expect(page.locator("#plans")).toContainText("Plano preservado");
	await expect(page.locator("#plans")).not.toContainText("Plano rejeitado");
});

test("persistência indisponível mostra erro e permite ajustar aparência", async ({
	page,
}) => {
	await page.addInitScript(() => {
		IDBFactory.prototype.open = () => {
			throw new DOMException("Bloqueado", "SecurityError");
		};
	});
	await page.goto("./");
	await expect(page.locator("#study-message")).toContainText(
		"armazenamento de estudos está indisponível",
	);
	await route(page, "configuracoes/aparencia");
	await page.getByText("Personalizar e restaurar").click();
	await page.getByLabel("Tema do painel").selectOption("dark");
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("dependências, materiais sob demanda, checklist e reagendamento", async ({
	page,
}) => {
	await page.goto("./");
	await newPlan(page);
	const addPlan = page
		.getByText("Trilha · Plano teste", { exact: true })
		.locator("..")
		.getByRole("button", { name: "Adicionar", exact: true });
	if (!(await addPlan.isVisible()))
		await page.getByText("Trilha · Plano teste", { exact: true }).click();
	await addPlan.click();
	const dialog = page.getByRole("dialog");
	await dialog
		.getByRole("combobox", { name: "Tipo", exact: true })
		.selectOption("activity");
	await dialog.getByRole("button", { name: "Continuar", exact: true }).click();
	await dialog.getByLabel("Título").fill("Praticar Git");
	await dialog.getByLabel("Data planejada").fill("2026-12-10");
	await dialog.getByText("Pré-requisitos", { exact: true }).click();
	await dialog
		.getByRole("checkbox", {
			name: "Tecnologia da Informação / Plano teste / Ler sobre Git",
		})
		.check();
	await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
	await expect(dialog).toBeHidden();
	await route(page, "inicio");
	await expect(page.locator("#home-primary")).not.toContainText("Praticar Git");
	await route(page, "planejamento/kanban");
	await page.getByLabel("Mover Praticar Git").selectOption("review");
	await expect(
		dialog.getByRole("heading", { name: "Confirmar exceção" }),
	).toBeVisible();
	await dialog.getByRole("button", { name: "Cancelar" }).click();
	await expect(page.getByLabel("Mover Praticar Git")).toHaveValue("todo");
	const tile = page.locator("#board article").filter({
		has: page.getByRole("heading", { name: "Praticar Git", exact: true }),
	});
	await tile.getByRole("button", { name: "Abrir atividade" }).click();
	const focus = page.locator("#focus-page");
	await focus.getByText("Modo edição", { exact: true }).click();
	await focus.getByText("Novo material", { exact: true }).click();
	await focus.getByLabel("Nome do material").fill("Documentação");
	await focus.getByLabel("Endereço").fill("https://example.com/git");
	await focus.getByRole("button", { name: "Adicionar material" }).click();
	await expect(
		focus.getByRole("link", { name: "Imagem · Documentação" }),
	).toHaveCount(1);
	await expect(focus.locator("img")).toHaveCount(0);
	await focus.getByText("Novo item", { exact: true }).click();
	await focus.getByLabel("Novo item do checklist").fill("Criar repositório");
	await focus.getByRole("button", { name: "Adicionar ao checklist" }).click();
	await focus.getByRole("checkbox", { name: "Criar repositório" }).check();
	await expect(
		focus.getByRole("checkbox", { name: "Criar repositório" }),
	).toBeChecked();
	await page.getByRole("link", { name: "Sair do modo foco" }).click();
	await route(page, "planejamento/calendario");
	await page.getByRole("button", { name: "Ver todas as datas" }).click();
	const event = page.locator("#schedule article").filter({
		has: page.getByRole("heading", { name: "Praticar Git", exact: true }),
	});
	await event.getByRole("button", { name: "Reagendar" }).click();
	await dialog.getByLabel("Data planejada").fill("2026-12-12");
	await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
	await expect(event).toContainText("12/12/2026");
});
