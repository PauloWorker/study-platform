import { expect, test } from "@playwright/test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
async function seed(page) {
	await page.evaluate(async () => {
		const repositoryPath = new URL("js/study/repository.js", location.href)
			.href;
		const modelPath = new URL("js/study/model.js", location.href).href;
		const { localRepository } = await import(repositoryPath);
		const { item, localDay } = await import(modelPath);
		const repository = await localRepository();
		await repository.change((data) => {
			const area = data.items[0];
			for (let i = 1; i <= 50; i++) {
				const trail = item("trail", `Trilha ${i}`, area.id);
				data.items.push(trail);
				for (let n = 1; n <= 5; n++) {
					const lesson = item("lesson", `Aula ${i}.${n}`, trail.id);
					const activity = item("activity", `Atividade ${i}.${n}`, lesson.id);
					if (i === 1 && n <= 2) activity.date = localDay();
					data.items.push(lesson, activity);
				}
			}
		});
		repository.close();
	});
	await page.reload();
}

test("rotas diretas, histórico, página inválida e persistência da apresentação", async ({
	page,
}) => {
	await page.goto("./#/planejamento/kanban");
	await expect(page.getByRole("region", { name: "Kanban" })).toBeVisible();
	await expect(page.getByRole("region", { name: "Metas" })).toBeHidden();
	await page.getByRole("link", { name: "Metas" }).click();
	await expect(page.locator("#page-title")).toBeFocused();
	await page.goBack();
	await expect(page.getByRole("region", { name: "Kanban" })).toBeVisible();
	await page.goForward();
	await expect(page.getByRole("region", { name: "Metas" })).toBeVisible();
	await page.goto("./#/configuracoes/estudo");
	await page.getByLabel("Quantidade de informações").selectOption("detailed");
	await page.reload();
	await expect(page.locator("html")).toHaveAttribute(
		"data-presentation",
		"detailed",
	);
	await page.goto("./#/rota-inexistente");
	await expect(
		page.getByRole("heading", { name: "Página não encontrada" }),
	).toBeVisible();
	await page.getByRole("link", { name: "Voltar ao início" }).click();
	await expect(
		page.getByRole("heading", { name: "O que estudar agora?" }),
	).toBeVisible();
});

test("árvore grande, busca, rascunho entre atividades e conclusão no modo foco", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("./#/estudos");
	await seed(page);
	await expect(page.locator("#plans .catalog-link")).toHaveCount(4);
	await page
		.getByRole("searchbox", { name: "Buscar nos estudos" })
		.fill("atividade 50.4");
	await expect(
		page.getByText("Trilha · Trilha 50", { exact: true }),
	).toBeVisible();
	await expect(page.locator("#plans [data-item]")).toHaveCount(4);
	await page.getByRole("button", { name: "Abrir", exact: true }).last().click();
	await expect(
		page.getByRole("heading", { name: "Atividade 50.4", level: 1 }),
	).toBeVisible();
	await page.getByText("Modo edição", { exact: true }).click();
	await page.getByText("Novo material", { exact: true }).click();
	await page.getByLabel("Nome do material").fill("Rascunho da atividade");
	await page.getByRole("link", { name: "Próxima atividade" }).click();
	await expect(
		page.getByRole("heading", { name: "Aula 50.5", level: 1 }),
	).toBeVisible();
	await page.goBack();
	await expect(page.getByLabel("Nome do material")).toHaveValue(
		"Rascunho da atividade",
	);
	await page
		.locator("#focus-body")
		.getByRole("button", { name: "Cancelar", exact: true })
		.first()
		.click();
	await page.getByRole("button", { name: "Concluir atividade" }).click();
	await expect(page.getByLabel("Estado do estudo")).toHaveValue("done");
});

test("axe-core no início e no modo foco com dados", async ({ page }) => {
	await page.goto("./");
	await seed(page);
	await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
	const axe = async () =>
		page.evaluate(async () =>
			(await window.axe.run()).violations.map(({ id, nodes }) => [
				id,
				nodes.map(({ target }) => target),
			]),
		);
	await expect(
		page.getByRole("button", { name: "Iniciar estudo", exact: true }).first(),
	).toBeVisible();
	expect(await axe()).toEqual([]);
	await page
		.locator("#home-primary")
		.getByRole("button", { name: "Iniciar estudo" })
		.click();
	await expect(
		page.locator("#focus-body").getByRole("heading", { name: "Checklist" }),
	).toBeVisible();
	expect(await axe()).toEqual([]);
});
