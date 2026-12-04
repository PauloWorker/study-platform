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
	quick: (area?: string) => void;
	quickActivity: (area: string) => void;
	open: (id: string) => void;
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
	visible: Set<string> | null,
	index: Map<string, Item[]>,
): HTMLElement {
	const known = index.get(entry.id) ?? [];
	const peers = index.get(entry.parent) ?? [];
	const controls: HTMLElement[] = [];
	const core: HTMLElement[] = [];
	const accessible = (text: string, label: string, run: () => void) => {
		const result = button(text, run);
		result.setAttribute("aria-label", label);
		return result;
	};
	if (trackable(entry)) core.push(button("Abrir", () => ctx.open(entry.id)));
	if (allowedParent("activity", entry) || entry.kind === "area")
		core.push(button("Adicionar", () => createChild(ctx, entry)));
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
	const position = peers.indexOf(entry);
	if (position > 0)
		controls.push(
			accessible(
				"↑",
				`Subir ${entry.title}`,
				() => void ctx.modify((d) => reorder(d, entry.id, -1)),
			),
		);
	if (position < peers.length - 1)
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
	const counts = trackable(entry) ? null : progress(ctx.data(), entry.id);
	const branch = details(
		`${kindName[entry.kind]} · ${entry.title}`,
		el("p", [meta], { class: "muted study-detail" }),
		...(counts?.total
			? [progressBar(counts.done, counts.total, "Progresso deste grupo")]
			: []),
		...(core.length ? [actions(...core)] : []),
		details("Gerenciar", actions(...controls)),
	);
	branch.dataset.item = entry.id;
	const showChildren = () => {
		if (!known.length || branch.querySelector(":scope > ul")) return;
		branch.append(
			el(
				"ul",
				known
					.filter((child) => !visible || visible.has(child.id))
					.map((child) => children(ctx, child, expanded, visible, index)),
				{ class: "study-tree" },
			),
		);
	};
	branch.open = visible !== null || expanded.has(entry.id);
	if (branch.open) showChildren();
	branch.addEventListener("toggle", () => {
		if (branch.open) showChildren();
		if (visible) return;
		if (branch.open) expanded.add(entry.id);
		else expanded.delete(entry.id);
	});
	return el("li", [branch]);
}

export function plans(
	ctx: ViewsContext,
	expanded: Set<string>,
	query = "",
	academic = false,
	selectedId = "",
) {
	const data = ctx.data();
	const index = new Map<string, Item[]>();
	for (const entry of data.items) {
		const siblings = index.get(entry.parent) ?? [];
		siblings.push(entry);
		index.set(entry.parent, siblings);
	}
	const normalize = (text: string) =>
		text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
	const term = normalize(query.trim());
	const visible = term ? new Set<string>() : null;
	if (visible)
		for (const entry of data.items) {
			if (normalize(entry.title).includes(term)) {
				visible.add(entry.id);
				for (const ancestor of chain(data, entry)) visible.add(ancestor.id);
			}
		}
	const roots = (index.get("") ?? []).filter(
		(entry) =>
			(!academic || normalize(entry.title) === "faculdade") &&
			(!visible || visible.has(entry.id)),
	);
	const base = academic ? "#/faculdade" : "#/estudos";
	const academicRoot = academic ? roots[0] : undefined;
	const selected = lookup(data, selectedId) ?? academicRoot;
	const label = academic ? "Disciplinas" : "Trilhas";
	if (
		selected &&
		(!academic ||
			chain(data, selected).some((entry) => entry.id === academicRoot?.id))
	) {
		const path = chain(data, selected);
		const breadcrumbs = el(
			"nav",
			[
				el("a", [academic ? "Faculdade" : "Áreas"], { href: base }),
				...path
					.slice(0, -1)
					.map((part) => el("a", [part.title], { href: `${base}/${part.id}` })),
				el("span", [selected.title], { "aria-current": "page" }),
			],
			{ class: "breadcrumbs", "aria-label": "Localização na biblioteca" },
		);
		const collection = (index.get(selected.id) ?? []).filter(
			(entry) => !visible || visible.has(entry.id),
		);
		if (!term && selected.kind === "area")
			return el(
				"div",
				[
					breadcrumbs,
					el("h3", [label]),
					collection.length
						? catalog(ctx, collection, base, false)
						: hint("Adicione um plano para começar."),
					details(
						"Gerenciar área",
						el("ul", [children(ctx, selected, expanded, null, index)], {
							class: "study-tree",
						}),
					),
				],
				{ class: "study-stack" },
			);
		const scope = new Set([
			selected.id,
			...collection.map((entry) => entry.id),
		]);
		if (term) for (const id of visible ?? []) scope.add(id);
		const opened = new Set([...expanded, selected.id]);
		return el(
			"div",
			[
				breadcrumbs,
				el(
					"ul",
					[children(ctx, selected, opened, term ? scope : null, index)],
					{ class: "study-tree library-detail" },
				),
			],
			{ class: "study-stack" },
		);
	}
	if (!term && !selectedId)
		return roots.length
			? catalog(ctx, roots, base, true)
			: hint("Crie uma área para organizar seus planos.");
	if (selectedId && !term)
		return el("p", [el("a", ["Voltar à biblioteca"], { href: base })]);
	return el(
		"div",
		[
			...(roots.length
				? [
						el(
							"ul",
							roots.map((root) =>
								children(ctx, root, expanded, visible, index),
							),
							{ class: "study-tree" },
						),
					]
				: [
						hint(
							term
								? "Nenhum título combina com a busca."
								: "Crie uma área para organizar seus planos.",
						),
					]),
		],
		{ class: "study-stack" },
	);
}

function catalog(
	ctx: ViewsContext,
	entries: Item[],
	base: string,
	areas: boolean,
) {
	return el(
		"ul",
		entries.map((entry, i) => {
			const count = ctx
				.data()
				.items.filter((child) => child.parent === entry.id).length;
			const summary = progress(ctx.data(), entry.id);
			return el("li", [
				el(
					"a",
					[
						el(
							"span",
							[
								areas
									? (["TI", "PR", "IA", "FA"][i] ??
										entry.title.slice(0, 2).toUpperCase())
									: kindName[entry.kind],
							],
							{ class: "catalog-mark", "aria-hidden": "true" },
						),
						el("strong", [entry.title]),
						hint(
							areas
								? `${count} ${count === 1 ? "trilha" : "trilhas"}`
								: `${summary.done} de ${summary.total} atividades concluídas`,
						),
					],
					{ href: `${base}/${entry.id}`, class: "catalog-link" },
				),
			]);
		}),
		{ class: "catalog-grid" },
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
			button("Abrir atividade", () => ctx.open(entry.id)),
			...(suggested
				? [button(startLabel, () => ctx.start(entry.id), true)]
				: []),
		),
	);
	list.dataset.entry = entry.id;
	return list;
}

export function home(ctx: ViewsContext) {
	const data = ctx.data();
	const list = recommendations(data);
	const active = data.active && lookup(data, data.active.activity);
	const next = active || list[0];
	const area = select(
		"onboarding-area",
		data.items
			.filter((item) => item.kind === "area")
			.map((item) => [item.id, item.title]),
	);
	const primary = next
		? card(
				el(
					"div",
					[
						el("p", [active ? "Sessão atual" : "Próximo estudo"], {
							class: "study-eyebrow",
						}),
						el("h2", [next.title]),
						hint(
							chain(data, next)
								.map((part) => part.title)
								.join(" / "),
						),
						hint(`${next.complexity} · ${next.minutes} min`),
					],
					{ class: "study-stack" },
				),
				actions(
					button(
						active ? "Continuar estudo" : "Iniciar estudo",
						() => ctx.start(next.id),
						true,
					),
				),
			)
		: !data.items.some((x) => x.kind === "trail")
			? card(
					el(
						"div",
						[
							el("h2", ["Seu primeiro plano"]),
							hint("Adicione uma atividade para organizar o próximo estudo."),
						],
						{ class: "study-stack" },
					),
					actions(
						labeled("Área de interesse", area),
						button("Criar primeiro plano", () => ctx.quick(area.value), true),
						button(
							"Criar uma atividade",
							() => (area.value ? ctx.quickActivity(area.value) : ctx.quick()),
							false,
						),
					),
				)
			: card(
					el("h2", ["Nenhuma atividade elegível"]),
					hint(
						"Adicione uma atividade ou confira os pré-requisitos e as datas.",
					),
					el("a", ["Gerenciar planos"], { href: "#/estudos" }),
				);
	primary.classList.add("next-study");
	primary.classList.toggle(
		"welcome",
		!data.items.some((entry) => entry.kind === "trail"),
	);
	const today = localDay();
	const todayRows = calendar(data).filter(
		({ day, entry }) =>
			day === today && trackable(entry) && entry.status !== "done",
	);
	const minutes = Math.floor(
		data.sessions
			.filter((entry) => localDay(entry.ended) === today)
			.reduce((sum, row) => sum + row.elapsed, 0) / 60000,
	);
	const daily = el(
		"div",
		[
			hint(
				`${minutes} min registrados · ${data.completions.filter((row) => localDay(row.at) === today).length} concluída(s)`,
			),
			...data.goals
				.filter((goal) => goal.period === "Diária")
				.slice(0, 3)
				.map((goal) =>
					progressBar(goalProgress(data, goal), goal.target, goal.title),
				),
		],
		{ class: "study-stack" },
	);
	return {
		primary,
		alternatives: list
			.filter((entry) => entry.id !== next?.id)
			.map((entry) => itemCard(ctx, entry, true)),
		today: todayRows.length
			? el(
					"ul",
					todayRows
						.slice(0, 4)
						.map(({ entry, label }) =>
							el(
								"li",
								[
									el("span", [entry.title]),
									hint(label),
									button("Abrir atividade", () => ctx.open(entry.id)),
								],
								{ class: "agenda-row" },
							),
						),
					{ class: "agenda-list" },
				)
			: hint("Nenhuma atividade planejada para hoje."),
		daily,
	};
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
				el("h3", [
					statusName[status],
					el("span", [String(entries.length)], { class: "board-count" }),
				]),
				...(entries.length ? entries : [hint("Sem atividades.")]),
			],
			{
				class: "study-column",
				"aria-label": statusName[status],
				"data-status": status,
			},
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
	const monthly = el("div", [], { class: "month-grid" });
	const dayPicker = el("input", [], { type: "date" });
	const result = el("p", [], { role: "status", class: "muted" });
	const list = el("div", [], { class: "calendar-events" });
	const filterDate = (day: string) => {
		dayPicker.value = day;
		let total = 0;
		for (const entry of list.querySelectorAll<HTMLElement>(
			"article[data-calendar-day]",
		)) {
			entry.hidden = Boolean(day && entry.dataset.calendarDay !== day);
			if (!entry.hidden) total++;
		}
		for (const entry of monthly.querySelectorAll("button[data-day]")) {
			const chosen = entry.getAttribute("data-day") === day;
			entry.setAttribute("aria-pressed", String(chosen));
			entry.classList.toggle("calendar-selected", chosen);
		}
		result.textContent = day
			? `${total} compromisso(s) em ${labelDate(day)}.`
			: "";
	};
	dayPicker.addEventListener("change", () => filterDate(dayPicker.value));
	if (period) {
		const [year, month] = period.split("-").map(Number);
		dayPicker.min = `${period}-01`;
		dayPicker.max = `${period}-${new Date(year, month, 0).getDate()}`;
	}
	if (/^\d{4}-\d{2}$/.test(period)) {
		const [year, number] = period.split("-").map(Number);
		const offset = (new Date(year, number - 1, 1).getDay() + 6) % 7;
		const days = new Date(year, number, 0).getDate();
		const totals = new Map<string, number>();
		for (const row of rows) totals.set(row.day, (totals.get(row.day) ?? 0) + 1);
		monthly.append(
			el("p", ["Seg"], { class: "month-label" }),
			...["Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((text) =>
				el("p", [text], { class: "month-label" }),
			),
		);
		for (let i = 0; i < offset; i++)
			monthly.append(el("span", [], { "aria-hidden": "true" }));
		for (let i = 1; i <= days; i++) {
			const day = `${period}-${String(i).padStart(2, "0")}`;
			const count = totals.get(day) ?? 0;
			const control = button(count ? `${i} · ${count}` : String(i), () =>
				filterDate(day),
			);
			control.dataset.day = day;
			control.setAttribute(
				"aria-label",
				`${labelDate(day)}, ${count} compromisso(s)`,
			);
			control.setAttribute("aria-pressed", "false");
			monthly.append(control);
		}
	}
	list.append(
		...(rows.length
			? rows.map(({ day, label, entry }) => {
					const row = card(
						el("h3", [entry.title], { tabindex: "-1" }),
						hint(
							`${label} · ${labelDate(day)}${entry.status !== "done" && day < localDay() ? " · Atrasada" : ""}`,
						),
						actions(
							button("Reagendar", () =>
								editItem(ctx, entry.kind, entry.parent, entry, true),
							),
						),
					);
					row.dataset.calendarDay = day;
					return row;
				})
			: [
					hint(
						"Sem datas planejadas para este período. Adicione datas ao editar uma aula, atividade ou plano.",
					),
				]),
	);
	return el(
		"div",
		[
			actions(
				labeled("Mês de referência", month),
				button("Ver todas as datas", () => onMonth("")),
			),
			monthly,
			actions(
				labeled("Dia dos compromissos", dayPicker),
				button("Limpar dia", () => filterDate("")),
			),
			result,
			list,
		],
		{ class: "study-stack" },
	);
}

export function agenda(ctx: ViewsContext) {
	const now = new Date();
	const today = localDay(now.getTime());
	now.setDate(now.getDate() + 1);
	const tomorrow = localDay(now.getTime());
	const groups = new Map<string, ReturnType<typeof calendar>>([
		["Atrasadas", []],
		["Hoje", []],
		["Amanhã", []],
		["Próximos dias", []],
	]);
	for (const row of calendar(ctx.data())) {
		if (row.entry.status === "done" && row.label !== "Revisão") continue;
		const group =
			row.day < today
				? "Atrasadas"
				: row.day === today
					? "Hoje"
					: row.day === tomorrow
						? "Amanhã"
						: "Próximos dias";
		groups.get(group)?.push(row);
	}
	const sections = [...groups]
		.filter(([, rows]) => rows.length)
		.map(([title, rows]) => {
			const group = details(
				`${title} · ${rows.length}`,
				el(
					"ul",
					rows.map(({ day, label, entry }) =>
						el(
							"li",
							[
								el("div", [
									el("strong", [entry.title]),
									hint(
										`${labelDate(day)} · ${label}${trackable(entry) ? ` · ${entry.minutes} min` : ""}`,
									),
								]),
								actions(
									...(trackable(entry)
										? [button("Abrir atividade", () => ctx.open(entry.id))]
										: []),
									button("Reagendar", () =>
										editItem(ctx, entry.kind, entry.parent, entry, true),
									),
									details(
										"Mais",
										button("Editar", () =>
											editItem(ctx, entry.kind, entry.parent, entry),
										),
									),
								),
							],
							{ class: "agenda-row" },
						),
					),
					{ class: "agenda-list" },
				),
			);
			group.className = "agenda-group";
			group.open = true;
			return group;
		});
	return sections.length
		? el("div", sections, { class: "agenda-groups" })
		: hint(
				"Nenhum compromisso na agenda. Defina datas nas suas aulas, atividades ou planos.",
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
							el(
								"p",
								[count >= goal.target ? "Meta cumprida" : "Em andamento"],
								{
									class:
										count >= goal.target ? "goal-state done" : "goal-state",
								},
							),
							details(
								"Gerenciar meta",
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
	const today = new Date();
	const monday = new Date(today);
	monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
	const first = new Date(today.getFullYear(), today.getMonth(), 1);
	const range = (date: Date, name: string) => {
		const since = localDay(date.getTime());
		const time = data.sessions
			.filter((row) => localDay(row.ended) >= since)
			.reduce((sum, row) => sum + row.elapsed, 0);
		const done = data.completions.filter(
			(row) => localDay(row.at) >= since,
		).length;
		return el("div", [
			el("strong", [name]),
			hint(`${Math.floor(time / 60000)} min · ${done} concluída(s)`),
		]);
	};
	const progressRows = modules.map((entry) => {
		const summary = progress(data, entry.id);
		const bar = progressBar(
			summary.done,
			summary.total,
			`${kindName[entry.kind]} · ${entry.title}`,
		);
		if (entry.kind !== "area" && entry.kind !== "trail")
			bar.classList.add("progress-detail");
		return bar;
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
	const weekly = Array.from({ length: 7 }, (_, index) => {
		const date = new Date(monday);
		date.setDate(monday.getDate() + index);
		const day = localDay(date.getTime());
		const active = data.sessions.filter(
			(entry) => localDay(entry.ended) === day,
		);
		const minutes = Math.floor(
			active.reduce((sum, entry) => sum + entry.elapsed, 0) / 60000,
		);
		return {
			label: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][index],
			minutes,
		};
	});
	const maximum = Math.max(1, ...weekly.map(({ minutes }) => minutes));
	const chart = el(
		"ul",
		weekly.map(({ label, minutes }) =>
			el("li", [
				el("span", [label]),
				el("meter", [], {
					value: String(minutes),
					max: String(maximum),
					"aria-label": `${label}: ${minutes} min`,
				}),
				el("span", [`${minutes} min`]),
			]),
		),
		{
			class: "weekly-chart",
			"aria-label": "Tempo registrado por dia desta semana",
		},
	);
	return grid(
		card(
			el("h3", ["Evolução por período"]),
			range(today, "Hoje"),
			range(monday, "Semana"),
			range(first, "Mês"),
			chart,
		),
		card(
			el("h3", ["Progresso por nível"]),
			hint(
				`${Math.floor(studiedMs / 60_000)} min registrados · ${data.completions.length} conclusões únicas`,
			),
			...progressRows.filter(
				(row) => !row.classList.contains("progress-detail"),
			),
			details(
				"Ver etapas e módulos",
				...progressRows.filter((row) =>
					row.classList.contains("progress-detail"),
				),
			),
		),
		card(
			el("h3", ["Cumprimento de metas"]),
			...(data.goals.length
				? data.goals.map((goal) =>
						progressBar(goalProgress(data, goal), goal.target, goal.title),
					)
				: [hint("Nenhuma meta cadastrada.")]),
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
