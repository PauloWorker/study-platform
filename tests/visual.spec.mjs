import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const scenarios = [
	["desktop", 1440, 920, 5, "light", "none"],
	["tablet", 854, 720, 50, "dark", "aero-dark"],
	["celular", 390, 844, 500, "light", "none"],
	["240p", 426, 240, 0, "dark", "none"],
	["4k", 3840, 2160, 5, "light", "aero-light"],
];

async function prepare(page, count) {
	return page.evaluate(async (total) => {
		if (!total) return "";
		const { localRepository } = await import(
			new URL("js/study/repository.js", location.href)
		);
		const { item, localDay } = await import(
			new URL("js/study/model.js", location.href)
		);
		const repository = await localRepository();
		const first = await repository.change((data) => {
			const titles = [
				"Redes e segurança",
				"Programação web",
				"Fundamentos de IA",
				"Engenharia de software",
			];
			const trails = data.items
				.slice(0, 4)
				.map((area, i) => item("trail", titles[i], area.id));
			const lessons = trails.map((trail) =>
				item("lesson", "Conceitos e prática", trail.id),
			);
			data.items.push(...trails, ...lessons);
			const tasks = [
				"Revisar o modelo TCP/IP",
				"Exercícios de JavaScript",
				"Ler sobre avaliação de modelos",
				"Preparar trabalho da disciplina",
				"Praticar testes de integração",
			];
			for (let i = 0; i < total; i++) {
				const task = item(
					"activity",
					i < tasks.length ? tasks[i] : `Exercício de revisão ${i + 1}`,
					lessons[i % 4].id,
				);
				const scheduled = new Date();
				scheduled.setDate(scheduled.getDate() + (i === 3 ? -1 : i % 4));
				task.date = localDay(scheduled.getTime());
				task.minutes = [20, 30, 25, 40][i % 4];
				task.status =
					i === 0
						? "doing"
						: i % 5 === 4
							? "done"
							: i % 5 === 2
								? "review"
								: "todo";
				if (task.status === "done") task.completed = Date.now();
				if (task.status !== "todo") task.started = task.completed ?? Date.now();
				task.content =
					"Compare os conceitos principais, registre as diferenças e aplique a teoria em um exercício curto.";
				task.materials = [
					{
						id: crypto.randomUUID(),
						kind: "Documentação",
						title: "Referência de estudo",
						url: "https://developer.mozilla.org/",
					},
				];
				task.checklist = [
					{
						id: crypto.randomUUID(),
						title: "Revisar conceitos principais",
						checked: false,
					},
				];
				data.items.push(task);
			}
			const entry = data.items.find(
				(candidate) => candidate.kind === "activity",
			);
			data.active = {
				activity: entry.id,
				trail: trails[0].id,
				area: data.items[0].id,
				label: entry.title,
				elapsed: 542000,
				started: Date.now(),
				runningSince: null,
			};
			data.goals.push({
				id: crypto.randomUUID(),
				title: "Estudar 25 minutos hoje",
				trail: "",
				period: "Diária",
				measure: "Minutos",
				target: 25,
			});
			data.sessions.push({
				id: crypto.randomUUID(),
				activity: entry.id,
				trail: trails[0].id,
				area: data.items[0].id,
				label: entry.title,
				elapsed: 720000,
				started: Date.now() - 720000,
				ended: Date.now(),
			});
		});
		repository.close();
		return first.active.activity;
	}, count);
}

for (const [name, width, height, count, mode, preview] of scenarios) {
	test(`capturas comparativas ${name} · ${count} atividades`, async ({
		page,
	}) => {
		test.setTimeout(60000);
		await page.setViewportSize({ width, height });
		await page.addInitScript(
			({ mode, preview }) => {
				localStorage.setItem(
					"study.appearance",
					JSON.stringify({ mode, preview }),
				);
			},
			{ mode, preview },
		);
		await page.goto("./");
		await expect(
			page.getByRole("button", { name: "Criar primeiro plano" }),
		).toBeVisible();
		const focus = await prepare(page, count);
		await page.reload();
		const routes =
			name === "240p" || name === "4k"
				? ["inicio", "estudos"]
				: [
						"inicio",
						"estudos",
						"faculdade",
						"planejamento/agenda",
						"planejamento/calendario",
						"planejamento/kanban",
						"planejamento/metas",
						"progresso",
						"configuracoes/aparencia",
						`foco/${focus}`,
					];
		const folder = join(
			"test-results",
			"capturas",
			process.env.UX_CAPTURE ?? "depois",
		);
		await mkdir(folder, { recursive: true });
		for (const route of routes) {
			await page.goto(`./#/${route}`);
			await expect(
				page.locator("main > [data-view]:visible").first(),
			).toBeVisible();
			await expect
				.poll(() =>
					page.evaluate(
						() => document.documentElement.scrollWidth <= innerWidth,
					),
				)
				.toBe(true);
			if (route === "inicio" && focus)
				await expect(
					page.getByRole("button", { name: "Continuar estudo" }),
				).toBeVisible();
			const captureName = route.startsWith("foco/")
				? "foco"
				: route.replaceAll("/", "-");
			await page.screenshot({
				path: join(folder, `${name}-${captureName}.png`),
				animations: "disabled",
			});
		}
	});
}
