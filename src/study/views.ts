import {
	actions,
	button,
	card,
	details,
	el,
	grid,
	hint,
	labeled,
	progressBar,
	select,
	type Choice,
} from "./dom.js";
import {
	createChild,
	editGoal,
	editItem,
	studyMaterials,
	type EditorContext,
} from "./editor.js";
import {
	allowedParent,
	complexities,
	kindName,
	labelDate,
	localDay,
	priorities,
	states,
	statusName,
	trackable,
	type Item,
	type Status,
} from "./model.js";
import {
	chain,
	descendants,
	duplicate,
	lookup,
	remove,
	reorder,
} from "./planning.js";
import {
	calendar,
	goalProgress,
	progress,
	recommendations,
	reviewDue,
} from "./progress.js";

export interface ViewsContext extends EditorContext {
	quick: () => void;
	ask: (
		title: string,
		description: string,
		apply: () => Promise<boolean>,
	) => void;
}
export interface Filters {
	area: string;
	trail: string;
	priority: string;
	complexity: string;
}

function children(
	ctx: ViewsContext,
	entry: Item,
	expanded: Set<string>,
): HTMLElement {
	const data = ctx.data();
	const known = data.items.filter((x) => x.parent === entry.id);
	const peers = data.items.filter((x) => x.parent === entry.parent);
	const controls: HTMLElement[] = [];
	const accessible = (text: string, label: string, run: () => void) => {
		const result = button(text, run);
		result.setAttribute("aria-label", label);
		return result;
	};
	if (trackable(entry))
		controls.push(button("Abrir", () => studyMaterials(ctx, entry.id)));
	if (allowedParent("activity", entry) || entry.kind === "area")
		controls.push(button("Adicionar", () => createChild(ctx, entry)));
	controls.push(
		accessible("Editar", `Editar ${entry.title}`, () =>
			editItem(ctx, entry.kind, entry.parent, entry),
		),
	);
	controls.push(
		accessible(
			"Duplicar",
			`Duplicar ${entry.title}`,
			() =>
				void ctx.modify(
					(d) => duplicate(d, entry.id),
					"Cópia criada sem o progresso original.",
				),
		),
	);
	const index = peers.indexOf(entry);
	if (index > 0)
		controls.push(
			accessible(
				"↑",
				`Subir ${entry.title}`,
				() => void ctx.modify((d) => reorder(d, entry.id, -1)),
			),
		);
	if (index < peers.length - 1)
		controls.push(
			accessible(
				"↓",
				`Descer ${entry.title}`,
				() => void ctx.modify((d) => reorder(d, entry.id, 1)),
			),
		);
	controls.push(
		accessible("Excluir", `Excluir ${entry.title}`, () => {
			const descendantsCount = descendants(ctx.data(), entry.id).size - 1;
			ctx.ask(
				"Excluir elemento",
				`Excluir “${entry.title}” e ${descendantsCount} item(ns) subordinado(s)? Metas vinculadas e referências removidas serão atualizadas. Sessões e histórico concluído serão preservados.`,
				() => ctx.modify((d) => remove(d, entry.id), "Elemento excluído."),
			);
		}),
	);
	const meta = trackable(entry)
		? `${statusName[entry.status]} · ${entry.complexity} · ${entry.minutes} min`
		: `${known.length} item(ns)`;
	const branch = details(
		`${kindName[entry.kind]} · ${entry.title}`,
		hint(meta),
		actions(...controls),
		...(known.length
			? [
					el(
						"ul",
						known.map((child) => children(ctx, child, expanded)),
						{ class: "study-tree" },
					),
				]
			: []),
	);
	branch.dataset.item = entry.id;
	branch.open = expanded.has(entry.id);
	branch.addEventListener("toggle", () => {
		if (branch.open) expanded.add(entry.id);
		else expanded.delete(entry.id);
	});
	return el("li", [branch]);
}

export function plans(ctx: ViewsContext, expanded: Set<string>) {
	const roots = ctx.data().items.filter((x) => x.kind === "area");
	return el(
		"div",
		[
			actions(
				button("Novo plano", ctx.quick, true),
				button("Nova área", () => editItem(ctx, "area", "")),
			),
			...(roots.length
				? [
						el(
							"ul",
							roots.map((root) => children(ctx, root, expanded)),
							{ class: "study-tree" },
						),
					]
				: [hint("Crie uma área para organizar seus planos.")]),
		],
		{ class: "study-stack" },
	);
}

function itemCard(ctx: ViewsContext, entry: Item, suggested = false) {
	const data = ctx.data(),
		path = chain(data, entry);
	const startLabel =
		entry.status === "doing"
			? "Continuar estudo"
			: reviewDue(entry)
				? "Revisar conteúdo"
				: "Iniciar estudo";
	const list = card(
		el("h3", [entry.title]),
		hint(
			path
				.filter((a) => a.kind === "area" || a.kind === "trail")
				.map((a) => a.title)
				.join(" · "),
		),
		el(
			"p",
			[
				`${entry.complexity} · ${entry.minutes} min · Prioridade ${entry.priority.toLowerCase()}`,
			],
			{ class: "muted" },
		),
		...(entry.deadline ? [hint(`Prazo ${labelDate(entry.deadline)}`)] : []),
		actions(
			button("Abrir atividade", () => studyMaterials(ctx, entry.id)),
			...(suggested
				? [button(startLabel, () => ctx.start(entry.id), true)]
				: []),
		),
	);
	list.dataset.entry = entry.id;
	return list;
}

export function recommended(ctx: ViewsContext): Node[] {
	const data = ctx.data();
	const list = recommendations(data);
	if (list.length) return list.map((entry) => itemCard(ctx, entry, true));
	if (!data.items.some((x) => x.kind === "trail"))
		return [
			card(
				el("h3", ["Seu primeiro plano"]),
				hint(
					"Crie um plano e adicione a primeira atividade para receber recomendações.",
				),
				actions(button("Criar primeiro plano", ctx.quick, true)),
			),
		];
	return [
		card(
			el("h3", ["Nenhuma atividade elegível"]),
			hint(
				"Adicione uma atividade ou confira os pré-requisitos e as datas do plano.",
			),
			el("a", ["Gerenciar planos"], { href: "#meus-estudos" }),
		),
	];
}

export function filterFields(
	ctx: ViewsContext,
	filters: Filters,
	onChange: () => void,
) {
	const data = ctx.data();
	const groups = Object.entries({
		area: data.items
			.filter((x) => x.kind === "area")
			.map((x): Choice => [x.id, x.title]),
		trail: data.items
			.filter((x) => x.kind === "trail")
			.map((x): Choice => [x.id, x.title]),
		priority: priorities,
		complexity: complexities,
	}) as [keyof Filters, readonly Choice[]][];
	const labels = {
		area: "Área",
		trail: "Trilha",
		priority: "Prioridade",
		complexity: "Complexidade",
	};
	return groups.map(([key, options]) => {
		const field = select(key, [["", "Todas"], ...options], filters[key]);
		filters[key] = field.value;
		field.addEventListener("change", () => {
			filters[key] = field.value;
			onChange();
		});
		return labeled(labels[key], field);
	});
}

export function board(ctx: ViewsContext, filters: Filters) {
	const data = ctx.data();
	const activities = data.items
		.filter((x) => x.kind === "activity")
		.filter((entry) => {
			const path = chain(data, entry).map((x) => x.id);
			return (
				(!filters.area || path.includes(filters.area)) &&
				(!filters.trail || path.includes(filters.trail)) &&
				(!filters.priority || entry.priority === filters.priority) &&
				(!filters.complexity || entry.complexity === filters.complexity)
			);
		});
	return states.map((status) => {
		const entries = activities
			.filter((entry) => entry.status === status)
			.map((entry) => {
				const tile = itemCard(ctx, entry);
				const move = select(
					"status",
					states.map((x) => [x, statusName[x]]),
					status,
				);
				move.classList.add("study-status");
				move.setAttribute("aria-label", `Mover ${entry.title}`);
				move.addEventListener("change", () => {
					const next = move.value as Status;
					move.value = status;
					ctx.move(entry.id, next);
				});
				tile.append(move);
				return tile;
			});
		return el(
			"section",
			[
				el("h3", [statusName[status]]),
				...(entries.length ? entries : [hint("Sem atividades.")]),
			],
			{ class: "study-column", "aria-label": statusName[status] },
		);
	});
}

export function schedule(
	ctx: ViewsContext,
	period: string,
	onMonth: (value: string) => void,
) {
	const month = el("input", [], { type: "month", value: period });
	month.addEventListener("change", () => onMonth(month.value));
	const rows = calendar(ctx.data()).filter(
		(x) => !period || x.day.startsWith(period),
	);
	return el(
		"div",
		[
			actions(
				labeled("Mês de referência", month),
				button("Ver todas as datas", () => onMonth("")),
			),
			...(rows.length
				? rows.map(({ day, label, entry }) =>
						card(
							el("h3", [entry.title]),
							hint(
								`${label} · ${labelDate(day)}${entry.status !== "done" && day < localDay() ? " · Atrasada" : ""}`,
							),
							actions(
								button("Reagendar", () =>
									editItem(ctx, entry.kind, entry.parent, entry, true),
								),
							),
						),
					)
				: [
						hint(
							"Sem datas planejadas para este período. Adicione datas ao editar uma aula, atividade ou plano.",
						),
					]),
		],
		{ class: "study-stack" },
	);
}

export function goalsView(ctx: ViewsContext) {
	const data = ctx.data();
	return el(
		"div",
		[
			actions(button("Nova meta", () => editGoal(ctx), true)),
			...(data.goals.length
				? data.goals.map((goal) => {
						const count = goalProgress(data, goal);
						return card(
							el("h3", [goal.title]),
							hint(
								`${goal.period} · ${goal.measure} · ${lookup(data, goal.trail)?.title ?? "Todas as trilhas"}`,
							),
							progressBar(count, goal.target, goal.title),
							actions(
								button("Editar meta", () => editGoal(ctx, goal)),
								button("Excluir meta", () =>
									ctx.ask("Excluir meta", `Remover “${goal.title}”?`, () =>
										ctx.modify((d) => {
											d.goals = d.goals.filter((g) => g.id !== goal.id);
										}, "Meta excluída."),
									),
								),
							),
						);
					})
				: [
						hint(
							"Defina uma meta por tempo estudado ou atividades concluídas.",
						),
					]),
		],
		{ class: "study-stack" },
	);
}

export function stats(ctx: ViewsContext) {
	const data = ctx.data();
	const studiedMs = data.sessions.reduce((sum, s) => sum + s.elapsed, 0);
	const modules = data.items.filter((x) => !trackable(x));
	const progressRows = modules.map((entry) => {
		const summary = progress(data, entry.id);
		return progressBar(
			summary.done,
			summary.total,
			`${kindName[entry.kind]} · ${entry.title}`,
		);
	});
	const history = [
		...data.sessions.map((s) => ({
			at: s.ended,
			text: `Sessão · ${s.label} · ${Math.floor(s.elapsed / 60_000)} min ${Math.floor(s.elapsed / 1000) % 60} s`,
		})),
		...data.completions.map((c) => ({
			at: c.at,
			text: `Conclusão · ${c.label}`,
		})),
	].sort((a, b) => b.at - a.at);
	return grid(
		card(
			el("h3", ["Progresso por nível"]),
			hint(
				`${Math.floor(studiedMs / 60_000)} min registrados · ${data.completions.length} conclusões únicas`,
			),
			...progressRows,
		),
		card(
			el("h3", ["Histórico recente"]),
			...(history.length
				? history.slice(0, 20).map((x) =>
						el("p", [`${labelDate(localDay(x.at))} · ${x.text}`], {
							class: "study-line study-separator",
						}),
					)
				: [hint("As sessões e conclusões aparecerão aqui.")]),
		),
	);
}
