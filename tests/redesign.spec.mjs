import { expect, test } from "@playwright/test";

test("atividade acadêmica fica na trilha escolhida e o plano guiado mantém os campos", async ({
	page,
}) => {
	await page.goto("./#/estudos");
	await page.getByRole("button", { name: "Novo plano", exact: true }).click();
	const first = page.getByRole("dialog");
	await first.getByLabel("Nome do plano").fill("Trilha de tecnologia");
	await first
		.getByLabel("Objetivo", { exact: true })
		.fill("Estudar protocolos");
	await first.getByRole("button", { name: "Criar plano" }).click();
	await expect(first).toBeHidden();
	await page.goto("./#/faculdade");
	await page.getByRole("button", { name: "Novo plano", exact: true }).click();
	const form = page.getByRole("dialog");
	await form.getByRole("button", { name: "Usar criação guiada" }).click();
	await form.getByLabel("Nome do plano").fill("Algoritmos I");
	await form.getByLabel("Objetivo", { exact: true }).fill("Estudar ordenação");
	await form.getByRole("button", { name: "Continuar", exact: true }).click();
	await form.getByLabel("Minutos por dia").fill("35");
	await form.getByRole("button", { name: "Continuar", exact: true }).click();
	await expect(form.getByLabel("Área")).toHaveValue(/.+/);
	await form.getByRole("button", { name: "Criar plano" }).click();
	await expect(
		page.getByText("Trilha · Algoritmos I", { exact: true }),
	).toBeVisible();
	await page
		.getByRole("button", { name: "Nova atividade", exact: true })
		.click();
	await expect(
		form.getByRole("combobox", { name: "Trilha" }).locator("option:checked"),
	).toHaveText("Faculdade / Algoritmos I");
	await form.getByLabel("Título da atividade").fill("Ordenação por inserção");
	await form.getByRole("button", { name: "Criar atividade" }).click();
	await expect(
		page.getByText("Atividade · Ordenação por inserção"),
	).toBeVisible();
});

test("agenda inclui atrasadas e atualiza a data sem gravação", async ({
	page,
}) => {
	await page.clock.install({ time: new Date(2026, 11, 4, 23, 58, 0) });
	await page.goto("./#/inicio");
	await page.getByRole("button", { name: "Criar uma atividade" }).click();
	const form = page.getByRole("dialog");
	await form.getByLabel("Título da atividade").fill("Revisar filas");
	await form.getByLabel("Nome da nova trilha").fill("Estruturas de dados");
	await form.getByLabel("Data planejada (opcional)").fill("2026-12-04");
	await form.getByRole("button", { name: "Criar atividade" }).click();
	await page.getByRole("link", { name: "Abrir agenda" }).click();
	await expect(
		page.locator(".agenda-group").filter({ hasText: "Hoje" }),
	).toContainText("Revisar filas");
	await page.clock.fastForward(121000);
	await expect(
		page.locator(".agenda-group").filter({ hasText: "Atrasadas" }),
	).toContainText("Revisar filas");
});

test("rascunho anterior ao 21º continua recuperável após recarregar", async ({
	page,
}) => {
	await page.goto("./");
	await page.getByRole("button", { name: "Criar primeiro plano" }).waitFor();
	const entries = await page.evaluate(async () => {
		const { localRepository } = await import(
			new URL("js/study/repository.js", location.href)
		);
		const { item } = await import(new URL("js/study/model.js", location.href));
		const repository = await localRepository();
		const items = await repository.change((data) => {
			const trail = item("trail", "Prática de redação", data.items[0].id);
			data.items.push(trail);
			for (let n = 1; n <= 21; n++)
				data.items.push(item("activity", `Revisão ${n}`, trail.id));
		});
		repository.close();
		return items.items
			.filter(({ kind }) => kind === "activity")
			.map(({ id }) => id);
	});
	await page.reload();
	for (const [index, id] of entries.entries()) {
		await page.goto(`./#/foco/${id}`);
		await page.getByText("Fazer anotações", { exact: true }).click();
		await page.getByLabel("Minhas anotações").fill(`Anotação ${index + 1}`);
	}
	await expect(
		page.getByRole("status").filter({ hasText: "mais de 20 rascunhos" }),
	).toBeVisible();
	await page.reload();
	await page.goto(`./#/foco/${entries[0]}`);
	await expect(page.getByLabel("Minhas anotações")).toHaveValue("Anotação 1");
});

test("Kanban compacto deixa as colunas acessíveis antes dos filtros", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("./#/planejamento/kanban");
	await expect(page.getByLabel("Estado no quadro")).toBeVisible();
	await expect(page.locator("#board-filters")).toBeHidden();
	await page.getByText("Filtros do quadro", { exact: true }).click();
	await expect(
		page.getByRole("combobox", { name: "Complexidade", exact: true }),
	).toBeVisible();
	await page.getByLabel("Estado no quadro").selectOption("review");
	await expect(
		page.getByRole("region", { name: "Em revisão", exact: true }),
	).toBeVisible();
});
