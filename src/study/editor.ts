import {
	actions,
	button,
	details,
	el,
	getData,
	grid,
	hint,
	input,
	labeled,
	select,
	textarea,
} from "./dom.js";
import {
	allowedParent,
	complexities,
	depths,
	item,
	kindName,
	kinds,
	labelDate,
	localDay,
	measures,
	mediaKinds,
	newId,
	periods,
	priorities,
	safeUrl,
	trackable,
	states,
	statusName,
	type Status,
	weekdays,
	type Goal,
	type Item,
	type Kind,
	type StudyData,
} from "./model.js";
import { reviewDue } from "./progress.js";
import {
	chain,
	createManual,
	descendants,
	lookup,
	upsert,
} from "./planning.js";

export interface EditorContext {
	data: () => StudyData;
	dialog: (title: string, ...body: Node[]) => void;
	close: () => void;
	modify: (
		apply: (data: StudyData) => void,
		message?: string,
	) => Promise<boolean>;
	error: (error: unknown) => void;
	start: (id: string) => void;
	move: (id: string, status: Status, after?: () => void) => void;
}

function dateField(name: string, value: string) {
	return input(name, value, { type: "date" });
}
function numberField(name: string, value: number, max = 1440) {
	return input(name, String(value), {
		type: "number",
		min: "1",
		max: String(max),
		required: "",
	});
}
function textField(name: string, value: string, required = false) {
	return input(name, value, required ? { required: "" } : {});
}
function selected(form: HTMLFormElement, name: string) {
	return new FormData(form).getAll(name).map(String);
}
function closeButton(ctx: EditorContext) {
	return button("Fechar", ctx.close);
}

function form(
	ctx: EditorContext,
	label: string,
	onSave: (form: HTMLFormElement) => Promise<void>,
	fields: Node[],
	cancel = ctx.close,
) {
	const submit = el("button", [label], {
		type: "submit",
		class: "button primary",
	});
	const node = el("form", [
		...fields,
		actions(button("Cancelar", cancel), submit),
	]);
	node.addEventListener("submit", async (event) => {
		event.preventDefault();
		submit.disabled = true;
		try {
			await onSave(node);
		} catch (error) {
			ctx.error(error);
		} finally {
			submit.disabled = false;
		}
	});
	return node;
}

function ancestry(data: StudyData, entry: Item) {
	return chain(data, entry)
		.map((x) => x.title)
		.join(" / ");
}
function lookupRequired(data: StudyData, id: string) {
	const value = lookup(data, id);
	if (!value) throw new Error("O elemento foi removido.");
	return value;
}

export function quickPlan(
	ctx: EditorContext,
	advanced: () => void,
	focusPlan: (id: string) => void,
	selectedArea = "",
) {
	const areas = ctx.data().items.filter((x) => x.kind === "area");
	if (!areas.length) {
		advanced();
		return;
	}
	const plan = form(
		ctx,
		"Criar plano",
		async (fields) => {
			const title = getData(fields, "title"),
				area = getData(fields, "area");
			let id = "";
			if (
				await ctx.modify((data) => {
					id = createManual(
						data,
						area,
						title,
						getData(fields, "objective"),
						getData(fields, "first"),
						getData(fields, "date"),
					);
					const trail = lookupRequired(data, id);
					trail.dailyMinutes =
						Number(getData(fields, "guidedMinutes")) || trail.dailyMinutes;
					const days = selected(fields, "guidedDays").map(Number);
					if (days.length) trail.days = days;
				}, "Plano criado.")
			) {
				ctx.close();
				focusPlan(id);
			}
		},
		[
			labeled("Nome do plano", textField("title", "", true)),
			labeled("Objetivo", textField("objective", "", true)),
			grid(
				labeled(
					"Área",
					select(
						"area",
						areas.map((x) => [x.id, x.title]),
						selectedArea,
					),
				),
				labeled("Data inicial", dateField("date", localDay())),
			),
			labeled("Primeira atividade (opcional)", textField("first", "")),
		],
	);
	const [name, objective, planDates, first, controls] = Array.from(
		plan.children,
	);
	if (!(controls instanceof HTMLElement)) return;
	const minutes = labeled("Minutos por dia", numberField("guidedMinutes", 45));
	const days = el(
		"fieldset",
		[
			el("legend", ["Dias disponíveis"]),
			...weekdays.map((day, index) =>
				labeled(
					day,
					el("input", [], {
						type: "checkbox",
						name: "guidedDays",
						value: String(index),
						...(index < 5 ? { checked: "" } : {}),
					}),
				),
			),
		],
		{ class: "study-days" },
	);
	const elements = [
		el("div", [name, objective], { class: "study-stack" }),
		el("div", [minutes, days], { class: "study-stack" }),
		el("div", [planDates, first], { class: "study-stack" }),
	];
	const stage = el("p", [], { class: "study-eyebrow", role: "status" });
	const submit = controls.querySelector<HTMLButtonElement>(
		'button[type="submit"]',
	);
	let step = -1;
	const back = button("Voltar etapa", () => show(step - 1));
	const next = button(
		"Continuar",
		() => {
			const fields = elements[step]?.querySelectorAll<
				HTMLInputElement | HTMLSelectElement
			>("input, select");
			if ([...(fields ?? [])].every((field) => field.reportValidity()))
				show(step + 1);
		},
		true,
	);
	const guide = button("Usar criação guiada", () => show(step < 0 ? 0 : -1));
	function show(nextStep: number) {
		step = nextStep;
		const names = [
			"Objetivo de aprendizagem",
			"Disponibilidade",
			"Organização do plano",
		];
		stage.hidden = step < 0;
		stage.textContent = step < 0 ? "" : `${step + 1}/3 · ${names[step]}`;
		guide.textContent =
			step < 0 ? "Usar criação guiada" : "Voltar à criação rápida";
		elements.forEach((part, index) => {
			part.hidden = step === -1 ? index === 1 : index !== step;
		});
		back.hidden = step <= 0;
		next.hidden = step === -1 || step === 2;
		if (submit) submit.hidden = step === 0 || step === 1;
		if (step >= 0)
			elements[step].querySelector<HTMLElement>("input,select")?.focus();
	}
	controls.prepend(back, next);
	plan.replaceChildren(
		stage,
		...elements,
		controls,
		guide,
		details(
			"Configuração avançada",
			button("Abrir formulário avançado", () => {
				if (
					!String(new FormData(plan).get("title") ?? "").trim() ||
					window.confirm(
						"Abrir outro formulário e descartar os campos deste plano?",
					)
				)
					advanced();
			}),
		),
	);
	show(-1);
	ctx.dialog("Novo plano", plan);
}

export function quickActivity(
	ctx: EditorContext,
	trails: Item[],
	preferred = "",
	area = "",
) {
	const choices = select(
		"parent",
		[
			["", "Escolha uma trilha"],
			...trails.map((entry): [string, string] => [
				entry.id,
				ancestry(ctx.data(), entry),
			]),
		],
		preferred,
	);
	choices.required = true;
	ctx.dialog(
		"Nova atividade",
		form(
			ctx,
			"Criar atividade",
			async (fields) => {
				const title = getData(fields, "title");
				const ok = await ctx.modify((data) => {
					const parent = trails.length
						? getData(fields, "parent")
						: createManual(
								data,
								area,
								getData(fields, "trail"),
								"",
								"",
								localDay(),
							);
					const entry = item("activity", title, parent);
					entry.date = getData(fields, "date");
					upsert(data, entry);
				}, "Atividade criada.");
				if (ok) ctx.close();
			},
			[
				labeled("Título da atividade", textField("title", "", true)),
				trails.length
					? labeled("Trilha", choices)
					: labeled("Nome da nova trilha", textField("trail", "", true)),
				labeled("Data planejada (opcional)", dateField("date", "")),
			],
		),
	);
}

function prerequisites(data: StudyData, draft: Item, ids: Set<string>) {
	const query = input("prerequisite-search", "", { type: "search" });
	const rows = data.items
		.filter((entry) => !ids.has(entry.id) && trackable(entry))
		.map((entry) => {
			const label = ancestry(data, entry);
			const box = el("input", [], {
				type: "checkbox",
				name: "requires",
				value: entry.id,
			});
			box.checked = draft.requires.includes(entry.id);
			return {
				label,
				row: el("label", [box, label], { class: "check-option" }),
			};
		});
	const list = el("div", [], { class: "check-list" });
	const results = el("p", [], { class: "muted", role: "status" });
	const update = () => {
		const term = query.value.trim().toLowerCase();
		let visible = 0;
		for (const { label, row } of rows) {
			row.hidden = !label.toLowerCase().includes(term);
			if (!row.hidden) visible++;
		}
		results.textContent = `${visible} opção(ões)`;
	};
	const disclosure = details(
		"Pré-requisitos",
		labeled("Buscar pré-requisito", query),
		el("fieldset", [
			el("legend", ["Aulas e atividades necessárias"]),
			results,
			list,
		]),
	);
	// Keep existing selections successful in FormData even when the disclosure stays closed.
	list.replaceChildren(
		...rows
			.filter(({ row }) => row.querySelector("input")?.checked)
			.map(({ row }) => row),
	);
	disclosure.addEventListener("toggle", () => {
		if (disclosure.open) {
			list.replaceChildren(...rows.map(({ row }) => row));
			update();
		}
	});
	query.addEventListener("input", update);
	return disclosure;
}

export function editItem(
	ctx: EditorContext,
	kind: Kind,
	parent: string,
	existing?: Item,
	datesOnly = false,
) {
	const data = ctx.data();
	const draft = existing ?? item(kind, "", parent);
	const ids = descendants(data, draft.id);
	const parents = data.items.filter(
		(entry) => !ids.has(entry.id) && allowedParent(kind, entry),
	);
	const parentSelect =
		kind === "area"
			? null
			: select(
					"parent",
					parents.map((x) => [x.id, ancestry(data, x)]),
					draft.parent,
				);
	if (kind !== "area" && !parents.length) {
		ctx.dialog(
			`Nova ${kindName[kind].toLowerCase()}`,
			hint("Crie primeiro a área ou o nível imediatamente acima."),
			closeButton(ctx),
		);
		return;
	}
	const calendarFields = grid(
		labeled(
			kind === "trail" ? "Data inicial" : "Data planejada",
			dateField("date", draft.date),
		),
		labeled("Prazo", dateField("deadline", draft.deadline)),
		...(trackable(draft)
			? [labeled("Data de revisão", dateField("review", draft.review))]
			: []),
	);
	const fields: Node[] = [];
	if (datesOnly) fields.push(calendarFields);
	else {
		fields.push(labeled("Título", textField("title", draft.title, true)));
		if (parentSelect) fields.push(labeled("Dentro de", parentSelect));
		if (kind !== "area")
			fields.push(
				labeled(
					kind === "lesson" ? "Objetivos de aprendizado" : "Objetivo",
					textarea("objective", draft.objective, 3000),
				),
			);
		fields.push(
			details(
				"Descrição",
				labeled(
					"Descrição do conteúdo",
					textarea("description", draft.description, 3000),
				),
			),
		);
		if (kind === "trail") {
			fields.push(
				calendarFields,
				grid(
					labeled(
						"Conhecimento inicial",
						select("knowledge", complexities, draft.knowledge),
					),
					labeled(
						"Prioridade do plano",
						select("priority", priorities, draft.priority),
					),
					labeled(
						"Minutos disponíveis por dia",
						numberField("dailyMinutes", draft.dailyMinutes),
					),
				),
			);
			fields.push(
				el(
					"fieldset",
					[
						el("legend", ["Dias disponíveis"]),
						...weekdays.map((day, index) =>
							labeled(
								day,
								el("input", [], {
									type: "checkbox",
									name: "days",
									value: String(index),
									...(draft.days.includes(index) ? { checked: "" } : {}),
								}),
							),
						),
					],
					{ class: "study-days" },
				),
			);
		}
		if (trackable(draft)) {
			fields.push(
				calendarFields,
				grid(
					labeled(
						"Complexidade",
						select("complexity", complexities, draft.complexity),
					),
					labeled("Prioridade", select("priority", priorities, draft.priority)),
					labeled("Profundidade", select("depth", depths, draft.depth)),
					labeled(
						"Duração estimada em minutos",
						numberField("minutes", draft.minutes),
					),
				),
			);
			fields.push(
				details(
					"Conteúdo e anotações",
					labeled(
						"Conteúdo textual",
						textarea("content", draft.content, 20000),
					),
					labeled("Anotações", textarea("notes", draft.notes, 12000)),
				),
			);
		}
		if (kind !== "area") fields.push(prerequisites(data, draft, ids));
	}
	ctx.dialog(
		datesOnly
			? "Reagendar"
			: `${existing ? "Editar" : "Criar"} ${kindName[kind].toLowerCase()}`,
		form(
			ctx,
			"Salvar",
			async (fields) => {
				const ok = await ctx.modify(
					(store) => {
						const current = existing ? lookupRequired(store, draft.id) : draft;
						const value = {
							...current,
							date: getData(fields, "date") || "",
							deadline: getData(fields, "deadline") || "",
							review: getData(fields, "review") || "",
						};
						if (!datesOnly) {
							value.title = getData(fields, "title");
							value.parent = getData(fields, "parent");
							value.objective = getData(fields, "objective");
							value.description = getData(fields, "description");
							value.requires = selected(fields, "requires");
							if (kind === "trail") {
								value.knowledge = getData(
									fields,
									"knowledge",
								) as Item["knowledge"];
								value.priority = getData(
									fields,
									"priority",
								) as Item["priority"];
								value.dailyMinutes = Number(getData(fields, "dailyMinutes"));
								value.days = selected(fields, "days").map(Number);
							}
							if (trackable(value)) {
								value.content = getData(fields, "content");
								value.notes = getData(fields, "notes");
								value.priority = getData(
									fields,
									"priority",
								) as Item["priority"];
								value.complexity = getData(
									fields,
									"complexity",
								) as Item["complexity"];
								value.depth = getData(fields, "depth") as Item["depth"];
								value.minutes = Number(getData(fields, "minutes"));
							}
						}
						upsert(store, value);
					},
					datesOnly ? "Datas atualizadas." : "Alterações salvas.",
				);
				if (ok) ctx.close();
			},
			fields,
		),
	);
}

export function studyMaterials(
	ctx: EditorContext,
	id: string,
	focus = false,
	editContext = ctx,
) {
	const target = lookup(ctx.data(), id);
	if (!target) return;
	const update = async (
		apply: (entry: Item) => void,
		submitted?: HTMLFormElement,
	) => {
		if (await ctx.modify((data) => apply(lookupRequired(data, id)))) {
			submitted?.dispatchEvent(new Event("study:draft-clear"));
			studyMaterials(ctx, id, focus, editContext);
		}
	};
	const cancelForm = (fields: HTMLFormElement) => () => {
		if (!focus) return ctx.close();
		fields.reset();
		fields.dispatchEvent(new Event("study:draft-clear"));
		const parent = fields.closest("details");
		if (parent) {
			parent.open = false;
			parent.querySelector("summary")?.focus();
		}
	};
	const attachments = target.materials.map((material) => {
		const url = safeUrl(material.url);
		const link = url
			? el("a", [`${material.kind} · ${material.title}`], {
					href: url,
					target: "_blank",
					rel: "noopener noreferrer",
					referrerpolicy: "no-referrer",
				})
			: hint("Link indisponível.");
		const wrapper = el("div", [link], { class: "study-stack study-separator" });
		if (url && material.kind === "Imagem")
			wrapper.append(
				button("Carregar imagem", () => {
					if (!wrapper.querySelector("img"))
						wrapper.append(
							el("img", [], {
								src: url,
								alt: material.title,
								loading: "lazy",
								referrerpolicy: "no-referrer",
								class: "study-media",
							}),
						);
				}),
			);
		const removeMaterial = button(
			`Remover material ${material.title}`,
			() =>
				void update((entry) => {
					entry.materials = entry.materials.filter((x) => x.id !== material.id);
				}),
		);
		if (focus) removeMaterial.classList.add("focus-edit-only");
		wrapper.append(removeMaterial);
		if (
			url &&
			material.kind === "Vídeo" &&
			/\.(mp4|webm|ogv)$/i.test(new URL(url).pathname)
		) {
			const loadVideo = button("Reproduzir vídeo", () => {
				const video = el("video", [], {
					controls: "",
					preload: "none",
					src: url,
					class: "study-media",
					"aria-label": material.title,
				});
				loadVideo.replaceWith(video);
				video.focus();
			});
			wrapper.append(loadVideo);
		}
		return wrapper;
	});
	const checklist = target.checklist.map((check) => {
		const box = el("input", [], {
			type: "checkbox",
			...(check.checked ? { checked: "" } : {}),
		});
		box.addEventListener("change", async () => {
			const checkValue = box.checked;
			if (
				!(await ctx.modify((data) => {
					const entry = lookupRequired(data, id).checklist.find(
						(x) => x.id === check.id,
					);
					if (entry) entry.checked = checkValue;
				}))
			)
				box.checked = !checkValue;
		});
		return el(
			"div",
			[
				el("label", [box, check.title], { class: "study-check" }),
				button(
					`Remover item ${check.title}`,
					() =>
						void update((entry) => {
							entry.checklist = entry.checklist.filter(
								(x) => x.id !== check.id,
							);
						}),
				),
			],
			{ class: "study-separator checklist-row" },
		);
	});
	const close = focus ? null : closeButton(ctx);
	const addMedia = form(
		ctx,
		"Adicionar material",
		async (fields) => {
			const url = safeUrl(getData(fields, "url"));
			if (!url)
				throw new Error("Use um endereço HTTP ou HTTPS sem credenciais.");
			await update(
				(entry) =>
					entry.materials.push({
						id: newId(),
						title: getData(fields, "title"),
						kind: getData(fields, "kind") as Item["materials"][number]["kind"],
						url,
					}),
				fields,
			);
		},
		[
			grid(
				labeled("Nome do material", textField("title", "", true)),
				labeled("Tipo de material", select("kind", mediaKinds)),
			),
			labeled(
				"Endereço",
				input("url", "", { type: "url", required: "", maxlength: "2048" }),
			),
		],
		() => cancelForm(addMedia)(),
	);
	const addCheck = form(
		ctx,
		"Adicionar ao checklist",
		async (fields) => {
			await update(
				(entry) =>
					entry.checklist.push({
						id: newId(),
						title: getData(fields, "title"),
						checked: false,
					}),
				fields,
			);
		},
		[labeled("Novo item do checklist", textField("title", "", true))],
		() => cancelForm(addCheck)(),
	);
	const studyText = [
		["Objetivo", target.objective],
		["Descrição", target.description],
		["Conteúdo", target.content],
		["Anotações", target.notes],
	]
		.filter(([, text]) => text)
		.map(([label, text]) =>
			el("section", [
				el(focus ? "h2" : "h3", [label]),
				el("p", [text], { class: "study-text" }),
			]),
		);
	const status = select(
		"status",
		states.map((x) => [x, statusName[x]]),
		target.status,
	);
	status.addEventListener("change", () => {
		const next = status.value as Status;
		status.value = target.status;
		ctx.move(id, next, () => studyMaterials(ctx, id, focus, editContext));
	});
	const dates = [
		target.started === null
			? ""
			: `Início ${labelDate(localDay(target.started))}`,
		target.completed === null
			? ""
			: `Conclusão ${labelDate(localDay(target.completed))}`,
	].filter(Boolean);
	const recordedMinutes = Math.floor(
		ctx
			.data()
			.sessions.filter((session) => session.activity === id)
			.reduce((sum, session) => sum + session.elapsed, 0) / 60_000,
	);

	const studyActions = actions(
		...(ctx.data().active?.activity === target.id ||
		(target.status === "done" && !reviewDue(target))
			? []
			: [
					button(
						"Iniciar ou retomar sessão",
						() => {
							if (!focus) ctx.close();
							ctx.start(id);
						},
						true,
					),
				]),
	);

	const notes = form(
		ctx,
		"Salvar anotações",
		async (fields) => {
			await update((entry) => {
				entry.notes = getData(fields, "study-notes");
			}, fields);
		},
		[labeled("Minhas anotações", textarea("study-notes", target.notes, 12000))],
		() => cancelForm(notes)(),
	);

	const editingControls = details(
		"Modo edição",
		details("Novo material", addMedia),
		details("Novo item", addCheck),
		actions(
			button("Editar conteúdo", () =>
				editItem(editContext, target.kind, target.parent, target),
			),
			...(close ? [close] : []),
		),
	);
	editingControls.className = "focus-editor";
	editingControls.open = !focus;

	ctx.dialog(
		target.title,
		el(
			"div",
			[
				hint(
					`${target.complexity} · ${target.minutes} min · ${labelDate(target.date)}`,
				),
				...studyText,
				hint(
					[...dates, `Tempo registrado: ${recordedMinutes} min`].join(" · "),
				),
				labeled("Estado do estudo", status),
				studyActions,
				...(focus && target.status !== "done"
					? [
							actions(
								button(
									"Concluir atividade",
									() =>
										ctx.move(id, "done", () =>
											studyMaterials(ctx, id, focus, editContext),
										),
									true,
								),
							),
						]
					: []),
				el(focus ? "h2" : "h3", ["Materiais"]),
				...attachments,
				el(focus ? "h2" : "h3", ["Checklist"]),
				...checklist,
				...(focus ? [details("Fazer anotações", notes)] : []),
				editingControls,
			],
			{ class: "study-stack" },
		),
	);
}

export function editGoal(ctx: EditorContext, existing?: Goal) {
	const value: Goal = existing ?? {
		id: newId(),
		title: "",
		trail: "",
		period: "Diária",
		measure: "Minutos",
		target: 25,
	};
	const trails = ctx.data().items.filter((x) => x.kind === "trail");
	ctx.dialog(
		existing ? "Editar meta" : "Nova meta",
		form(
			ctx,
			"Salvar meta",
			async (fields) => {
				const ok = await ctx.modify((data) => {
					const goal = {
						...value,
						title: getData(fields, "title"),
						trail: getData(fields, "trail"),
						period: getData(fields, "period") as Goal["period"],
						measure: getData(fields, "measure") as Goal["measure"],
						target: Number(getData(fields, "target")),
					};
					const index = data.goals.findIndex((x) => x.id === value.id);
					if (index < 0) data.goals.push(goal);
					else data.goals[index] = goal;
				}, "Meta salva.");
				if (ok) ctx.close();
			},
			[
				labeled("Nome da meta", textField("title", value.title, true)),
				labeled(
					"Trilha",
					select(
						"trail",
						[
							["", "Todas"],
							...trails.map((x): [string, string] => [x.id, x.title]),
						],
						value.trail,
					),
				),
				grid(
					labeled("Período", select("period", periods, value.period)),
					labeled("Medida", select("measure", measures, value.measure)),
					labeled("Quantidade", numberField("target", value.target, 100000)),
				),
			],
		),
	);
}

export function createChild(ctx: EditorContext, parent: Item) {
	const choices = kinds.filter((kind) => allowedParent(kind, parent));
	const chooser = select(
		"kind",
		choices.map((k) => [k, kindName[k]]),
	);
	if (!choices.length) return;
	if (choices.length === 1) {
		editItem(ctx, choices[0], parent.id);
		return;
	}
	ctx.dialog(
		`Adicionar a ${parent.title}`,
		labeled("Tipo", chooser),
		actions(
			closeButton(ctx),
			button(
				"Continuar",
				() => editItem(ctx, chooser.value as Kind, parent.id),
				true,
			),
		),
	);
}
