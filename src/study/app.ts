import { currentRoute, go, routeEvent } from "../ui/router.js";
import {
	actions,
	button,
	el,
	hint,
	input,
	labeled,
	select,
	progressBar,
} from "./dom.js";
import {
	editItem,
	quickActivity,
	quickPlan,
	studyMaterials,
} from "./editor.js";
import {
	empty,
	localDay,
	states,
	statusName,
	trackable,
	type StudyData,
} from "./model.js";
import { chain, lookup, missing } from "./planning.js";
import { elapsed, timer, transition } from "./progress.js";
import { localRepository, type StudyRepository } from "./repository.js";
import { maxBackupBytes, parseBackup } from "./validation.js";
import {
	agenda,
	board,
	filterFields,
	goalsView,
	plans,
	home,
	schedule,
	stats,
	type Filters,
	type ViewsContext,
} from "./views.js";

const find = (id: string) => document.getElementById(id);
const primary = find("home-primary"),
	today = find("home-today"),
	daily = find("home-daily");
const agendaList = find("agenda-list"),
	focusBody = find("focus-body"),
	planTools = find("plan-tools");
const dialog = document.querySelector<HTMLDialogElement>("#study-dialog");
const dialogTitle = find("study-dialog-title"),
	dialogBody = find("study-dialog-body"),
	dialogError = find("study-dialog-error");
const rec = find("recommendations"),
	list = find("plans"),
	boardView = find("board"),
	fields = find("board-filters"),
	dates = find("schedule");
const goals = find("goals"),
	statistics = find("stats"),
	backups = find("backup-actions"),
	session = find("session"),
	message = find("study-message");

if (
	primary &&
	today &&
	daily &&
	agendaList &&
	focusBody &&
	planTools &&
	dialog &&
	dialogTitle &&
	dialogBody &&
	dialogError &&
	rec &&
	list &&
	boardView &&
	fields &&
	dates &&
	goals &&
	statistics &&
	backups &&
	session &&
	message
) {
	let data = empty();
	let repository: StudyRepository;
	let query = "";
	let ready = false;
	let focusItem = "";
	let returnPage = currentRoute().page === "estudos" ? "#/estudos" : "#/inicio";
	let loadedFocus = "";
	let loadedFocusRevision = -1;
	let draftNotice = false;
	const focusEditing = new Set<string>();
	const draftKey = "study.focus-drafts";
	const focusDrafts = new Map<string, Map<number, Record<string, string>>>();
	try {
		const entries: [string, [number, Record<string, string>][]][] = JSON.parse(
			sessionStorage.getItem(draftKey) ?? "[]",
		);
		for (const [id, forms] of entries) focusDrafts.set(id, new Map(forms));
	} catch {
		/* The current tab still supports in-memory drafts. */
	}
	let draftStorageLimited = false;
	const persistDrafts = () => {
		try {
			if (!focusDrafts.size) sessionStorage.removeItem(draftKey);
			else
				sessionStorage.setItem(
					draftKey,
					JSON.stringify(
						[...focusDrafts].map(([id, forms]) => [id, [...forms]]),
					),
				);
		} catch {
			if (!draftStorageLimited)
				announce(
					"O armazenamento da sessão está indisponível. Mantenha esta página aberta até salvar os rascunhos.",
					true,
				);
			draftStorageLimited = true;
		}
	};
	const saveDraft = (event: Event) => {
		const field = event.target;
		if (
			!(
				field instanceof HTMLInputElement ||
				field instanceof HTMLSelectElement ||
				field instanceof HTMLTextAreaElement
			)
		)
			return;
		const form = field.form;
		if (!form || !field.name || !focusItem) return;
		const forms = [...(focusBody?.querySelectorAll("form") ?? [])];
		const drafts =
			focusDrafts.get(focusItem) ?? new Map<number, Record<string, string>>();
		const index = forms.indexOf(form);
		drafts.set(index, { ...drafts.get(index), [field.name]: field.value });
		focusDrafts.set(focusItem, drafts);
		persistDrafts();
		if (focusDrafts.size === 21 && !draftNotice) {
			draftNotice = true;
			announce(
				"Há mais de 20 rascunhos abertos. Você pode recuperá-los nesta aba até salvar ou cancelar cada um.",
			);
		}
		updateDraftWarning();
	};
	focusBody.addEventListener("input", saveDraft);
	focusBody.addEventListener("change", saveDraft);
	let month = localDay().slice(0, 7);
	let timerOutput: HTMLOutputElement | null = null;
	let modalDirty = false;
	const warnBeforeUnload = (event: BeforeUnloadEvent) => {
		if (!modalDirty && (!draftStorageLimited || focusDrafts.size === 0)) return;
		event.preventDefault();
		event.returnValue = true;
	};
	const updateDraftWarning = () => {
		if (modalDirty || (draftStorageLimited && focusDrafts.size))
			window.addEventListener("beforeunload", warnBeforeUnload);
		else window.removeEventListener("beforeunload", warnBeforeUnload);
	};
	dialog.addEventListener("input", () => {
		modalDirty = true;
		updateDraftWarning();
	});
	dialog.addEventListener("close", () => {
		modalDirty = false;
		updateDraftWarning();
	});

	const expanded = new Set<string>();
	const filters: Filters = {
		area: "",
		trail: "",
		priority: "",
		complexity: "",
	};
	const channel =
		typeof BroadcastChannel === "undefined"
			? null
			: new BroadcastChannel("study.planning");
	const announce = (text: string, error = false) => {
		message.hidden = false;
		message.classList.toggle("study-error", error);
		message.textContent = text;
	};
	const showError = (error: unknown) => {
		const text =
			error instanceof Error
				? error.message
				: "Não foi possível acessar o armazenamento de estudos.";
		if (dialog.open) dialogError.textContent = text;
		else announce(text, true);
	};
	const modal = (title: string, ...body: Node[]) => {
		dialogTitle.textContent = title;
		dialogBody.replaceChildren(...body);
		dialogError.textContent = "";
		if (!dialog.open) dialog.showModal();
		else dialogBody.querySelector<HTMLElement>("input,select,button")?.focus();
	};
	const modify: ViewsContext["modify"] = async (apply, text) => {
		try {
			const updated = await repository.change(apply);
			if (updated.revision >= data.revision) {
				data = updated;
				render();
			}
			if (text) announce(text);
			channel?.postMessage("updated");
			return true;
		} catch (error) {
			showError(error);
			return false;
		}
	};
	const confirmChange: ViewsContext["ask"] = (title, description, apply) => {
		const confirm = button(
			"Confirmar",
			async () => {
				confirm.disabled = true;
				if (await apply()) dialog.close();
				confirm.disabled = false;
			},
			true,
		);
		modal(
			title,
			hint(description),
			actions(
				button("Cancelar", () => dialog.close()),
				confirm,
			),
		);
	};
	const renderPlans = () =>
		list.replaceChildren(
			plans(
				ctx,
				expanded,
				query,
				currentRoute().page === "faculdade",
				currentRoute().activity,
			),
		);
	const openPlan = (id: string) => {
		const entry = lookup(data, id);
		if (entry)
			for (const ancestor of chain(data, entry)) expanded.add(ancestor.id);
		expanded.add(id);
		search.value = query = "";
		const page = currentRoute().page;
		if (page === "inicio") return;
		go(page === "faculdade" ? "faculdade" : "estudos", id);
	};
	const openFocus = (id: string) => {
		if (currentRoute().page !== "foco")
			returnPage = location.hash.startsWith("#/") ? location.hash : "#/inicio";
		const exit = find("focus-exit");
		exit?.setAttribute("href", returnPage);
		go("foco", id);
	};
	const ctx: ViewsContext = {
		data: () => data,
		dialog: modal,
		close: () => dialog.close(),
		modify,
		error: showError,
		ask: confirmChange,
		open: openFocus,
		quickActivity: (area) => quickActivity(ctx, [], "", area),
		quick: (area) =>
			quickPlan(
				ctx,
				() => editItem(ctx, "trail", ""),
				openPlan,
				area ||
					(currentRoute().page === "faculdade"
						? data.items.find(
								(item) =>
									item.kind === "area" &&
									item.title.toLowerCase() === "faculdade",
							)?.id
						: undefined),
			),
		move: (id, status, after) => {
			const entry = lookup(data, id);
			if (!entry) return;
			const pending = missing(data, entry);
			const apply = async (override: boolean) => {
				const ok = await modify(
					(d) => transition(d, id, status, override),
					"Status atualizado.",
				);
				if (ok && !override) after?.();
				if (ok && override) renderFocus(true);
				return ok;
			};
			if (status !== "todo" && pending.length) {
				const titles = pending
					.map((id) => lookup(data, id)?.title ?? "Atividade")
					.join(", ");
				confirmChange(
					"Confirmar exceção",
					`Pré-requisitos pendentes: ${titles}. Deseja mover mesmo assim?`,
					() => apply(true),
				);
			} else void apply(false);
		},

		start: (id) => {
			if (data.active?.activity === id) {
				openFocus(id);
				return;
			}
			void modify((d) => timer(d, "start", id), "Sessão iniciada.").then(
				(ok) => {
					if (ok) {
						openFocus(id);
						renderFocus();
					}
				},
			);
		},
	};
	const search = input("search", "", {
		type: "search",
		placeholder: "Buscar pelo título",
	});
	search.addEventListener("input", () => {
		query = search.value;
		renderPlans();
	});
	planTools.replaceChildren(
		actions(
			button("Novo plano", () => ctx.quick(), true),
			button("Nova atividade", () => {
				const route = currentRoute();
				const selected = lookup(data, route.activity);
				const academic = data.items.find(
					(item) =>
						item.kind === "area" && item.title.toLowerCase() === "faculdade",
				);
				const scope =
					selected?.kind === "area"
						? selected.id
						: route.page === "faculdade"
							? academic?.id
							: undefined;
				const parents = data.items.filter(
					(candidate) =>
						candidate.kind === "trail" &&
						(!scope || candidate.parent === scope),
				);
				if (selected?.kind === "trail")
					quickActivity(ctx, [selected], selected.id);
				else if (parents.length) quickActivity(ctx, parents);
				else ctx.quick(scope);
			}),
			button("Nova área", () => editItem(ctx, "area", "")),
		),
		labeled("Buscar nos estudos", search),
	);

	function renderFocus(force = false) {
		const { page, activity } = currentRoute();
		if (page !== "foco" || !ready) return;
		const entry = lookup(data, activity);
		const heading = find("page-title");
		if (heading) heading.textContent = entry?.title ?? "Atividade indisponível";
		if (!entry || !trackable(entry)) {
			focusItem = loadedFocus = "";
			focusBody?.replaceChildren(
				hint("A atividade foi removida ou o endereço está incorreto."),
			);
			return;
		}
		focusItem = entry.id;
		if (
			!force &&
			loadedFocus === focusItem &&
			loadedFocusRevision === data.revision
		)
			return;
		loadedFocus = focusItem;
		loadedFocusRevision = data.revision;
		const path = chain(data, entry);
		const trail = path.find((item) => item.kind === "trail");
		const related = data.items.filter(
			(item) =>
				trackable(item) &&
				(item.parent === entry.parent ||
					(trail &&
						chain(data, item).some((parent) => parent.id === trail.id))),
		);
		const index = related.findIndex((item) => item.id === activity);
		const previous = related[index - 1],
			next = related[index + 1];
		const locationLine = el(
			"nav",
			[
				el("a", ["Meus estudos"], { href: "#/estudos" }),
				...path.map((item) => el("span", [item.title])),
			],
			{ class: "breadcrumbs", "aria-label": "Localização na trilha" },
		);
		const done = entry.checklist.filter((item) => item.checked).length;
		const footer = actions(
			...(previous
				? [el("a", ["Atividade anterior"], { href: `#/foco/${previous.id}` })]
				: []),
			...(next
				? [el("a", ["Próxima atividade"], { href: `#/foco/${next.id}` })]
				: []),
		);
		const focusContext = {
			...ctx,
			close: () => {},
			dialog: (_title: string, ...body: Node[]) => {
				focusBody?.replaceChildren(
					locationLine,
					...(entry.checklist.length
						? [progressBar(done, entry.checklist.length, "Checklist")]
						: []),
					...body,
					footer,
					el("details", [
						el("summary", ["Assistente IA"]),
						hint("Ajuda contextual indisponível nesta etapa."),
					]),
				);
				const drafts = focusDrafts.get(entry.id);
				const forms = [...(focusBody?.querySelectorAll("form") ?? [])];
				const editor =
					focusBody?.querySelector<HTMLDetailsElement>(".focus-editor");
				if (editor) {
					editor.open = focusEditing.has(entry.id) || Boolean(drafts?.size);
					editor.addEventListener("toggle", () => {
						if (editor.open) focusEditing.add(entry.id);
						else focusEditing.delete(entry.id);
					});
				}
				forms.forEach((form, i) => {
					const saved = drafts?.get(i);
					const disclosure = form.closest("details");
					if (saved && disclosure) disclosure.open = true;
					if (saved)
						for (const [key, value] of Object.entries(saved)) {
							const field = form.elements.namedItem(key);
							if (
								field instanceof HTMLInputElement ||
								field instanceof HTMLSelectElement ||
								field instanceof HTMLTextAreaElement
							)
								field.value = value;
						}
					form.addEventListener("study:draft-clear", () => {
						const current = focusDrafts.get(entry.id);
						current?.delete(i);
						if (current?.size === 0) focusDrafts.delete(entry.id);
						persistDrafts();
						updateDraftWarning();
					});
				});
			},
		};
		studyMaterials(focusContext, entry.id, true, {
			...ctx,
			close: () => {
				ctx.close();
				renderFocus(true);
			},
		});
	}
	window.addEventListener(routeEvent, () => {
		if (!ready) return;
		render();
		renderFocus();
	});

	const renderDates = () =>
		dates.replaceChildren(
			schedule(ctx, month, (value) => {
				month = value;
				renderDates();
				dates.querySelector("input")?.focus();
			}),
		);
	const mobileState = select(
		"board-column",
		states.map((state) => [state, statusName[state]]),
	);
	const compactBoard = matchMedia("(max-width: 46em)");
	const boardFilters =
		document.querySelector<HTMLDetailsElement>(".board-filter");
	const syncFilterDisclosure = () => {
		if (boardFilters) boardFilters.open = !compactBoard.matches;
	};
	syncFilterDisclosure();
	compactBoard.addEventListener("change", syncFilterDisclosure);
	const syncBoard = () => {
		for (const column of boardView.querySelectorAll<HTMLElement>(
			"[data-status]",
		))
			column.hidden =
				compactBoard.matches && column.dataset.status !== mobileState.value;
	};
	mobileState.addEventListener("change", syncBoard);
	compactBoard.addEventListener("change", syncBoard);
	find("board-state-picker")?.append(labeled("Estado no quadro", mobileState));
	const renderBoard = () => {
		boardView.replaceChildren(...board(ctx, filters));
		syncBoard();
	};
	const renderClock = () => {
		if (!data.active || !timerOutput) return;
		const ms = elapsed(data.active);
		const seconds = Math.floor(ms / 1000);
		timerOutput.textContent = [
			Math.floor(seconds / 3600),
			Math.floor(seconds / 60) % 60,
			seconds % 60,
		]
			.map((x) => String(x).padStart(2, "0"))
			.join(":");
	};
	let renderedSession: StudyData["active"] | undefined;
	const renderSession = () => {
		const active = data.active;
		if (JSON.stringify(renderedSession) === JSON.stringify(active)) return;
		renderedSession = active;
		session.hidden = !active;
		if (!active) {
			session.replaceChildren();
			timerOutput = null;
			return;
		}
		timerOutput = el("output", [], {
			"aria-label": "Tempo da sessão",
			"aria-live": "off",
		});
		const paused = active.runningSince === null;
		const setup = (action: "pause" | "resume" | "finish", label: string) =>
			button(label, async () => {
				const ok = await modify(
					(d) => timer(d, action, active.activity),
					action === "finish" ? "Sessão registrada no histórico." : undefined,
				);
				if (ok && action !== "finish")
					session.querySelector<HTMLButtonElement>("button")?.focus();
				if (ok && action === "finish") find("page-title")?.focus();
			});
		session.replaceChildren(
			el("div", [
				el("a", [active.label], {
					"aria-label": `${paused ? "Sessão pausada" : "Sessão em andamento"} · ${active.label}`,
					href: `#/foco/${active.activity}`,
					class: "session-link",
					title: paused ? "Sessão pausada" : "Sessão em andamento",
				}),
			]),
			timerOutput,
			actions(
				setup(paused ? "resume" : "pause", paused ? "Retomar" : "Pausar"),
				setup("finish", "Finalizar sessão"),
			),
		);
		renderClock();
	};
	const rendered = new Map<string, string>();
	function render() {
		const focused = document.activeElement;
		const name =
			focused instanceof HTMLElement
				? focused.getAttribute("aria-label")
				: null;
		const group =
			focused instanceof HTMLElement
				? focused.closest("#plans,#board,#recommendations,#goals")
				: null;
		const { page } = currentRoute();
		const token = `${data.revision}:${localDay()}:${currentRoute().activity}`;
		if (rendered.get(page) !== token) {
			if (page === "inicio") {
				const content = home(ctx);
				primary?.replaceChildren(content.primary);
				today?.replaceChildren(content.today);
				daily?.replaceChildren(content.daily);
				rec?.replaceChildren(...content.alternatives);
				find("recomendacoes")?.toggleAttribute(
					"data-empty",
					!content.alternatives.length,
				);
			}
			if (page === "estudos" || page === "faculdade") renderPlans();
			if (page === "planejamento/kanban") {
				fields?.replaceChildren(...filterFields(ctx, filters, renderBoard));
				renderBoard();
			}
			if (page === "planejamento/calendario") renderDates();
			if (page === "planejamento/agenda")
				agendaList?.replaceChildren(agenda(ctx));
			if (page === "planejamento/metas") goals?.replaceChildren(goalsView(ctx));
			if (page === "progresso") statistics?.replaceChildren(stats(ctx));
			rendered.set(page, token);
			if (page === "estudos") rendered.delete("faculdade");
			if (page === "faculdade") rendered.delete("estudos");
		}
		renderSession();
		if (name && group && focused && !focused.isConnected)
			[...group.querySelectorAll<HTMLElement>("[aria-label]")]
				.find((x) => x.getAttribute("aria-label") === name)
				?.focus({ preventScroll: true });
	}

	const download = async () => {
		try {
			const backup = await repository.read();
			if (backup.active)
				backup.active = {
					...backup.active,
					elapsed: elapsed(backup.active),
					runningSince: null,
				};
			const file = new Blob([JSON.stringify(backup)], {
				type: "application/json",
			});
			const url = URL.createObjectURL(file);
			const link = el("a", [], {
				href: url,
				download: `caderno-estudos-${localDay()}.json`,
			});
			link.click();
			setTimeout(() => URL.revokeObjectURL(url), 1000);
		} catch (error) {
			showError(error);
		}
	};
	const upload = input("backup", "", {
		type: "file",
		accept: "application/json,.json",
	});
	upload.addEventListener("change", async () => {
		const file = upload.files?.[0];
		upload.value = "";
		if (!file) return;
		try {
			if (file.size > maxBackupBytes)
				throw new Error("Backup acima do limite de 4 MB.");
			const restored = parseBackup(await file.text());
			const expectedRevision = data.revision;
			// An exported running timer must not begin silently in a different browser.
			if (restored.active) restored.active.runningSince = null;
			confirmChange(
				"Substituir dados de estudo",
				`O backup contém ${restored.items.filter((x) => x.kind === "trail").length} plano(s) e ${restored.sessions.length} sessão(ões). Importar substituirá todos os estudos deste navegador.`,
				() =>
					modify((current) => {
						const revision = current.revision;
						if (revision !== expectedRevision)
							throw new Error(
								"Os estudos mudaram em outra aba. Abra o backup novamente para confirmar.",
							);
						Object.assign(current, restored, { revision });
						expanded.clear();
					}, "Backup importado."),
			);
		} catch (error) {
			showError(error);
		}
	});
	localRepository()
		.then(async (connection) => {
			repository = connection;
			data = await repository.read();
			ready = true;
			render();
			renderFocus();
			backups.replaceChildren(
				button("Exportar backup", () => void download()),
				labeled("Importar backup JSON", upload),
			);
			let day = localDay();
			const refresh = () => {
				renderClock();
				const current = localDay();
				if (current === day) return;
				if (month === day.slice(0, 7)) month = current.slice(0, 7);
				day = current;
				render();
			};
			window.setInterval(refresh, 1000);
			document.addEventListener("visibilitychange", refresh);
			channel?.addEventListener("message", async () => {
				try {
					const newer = await repository.read();
					if (newer.revision > data.revision) {
						data = newer;
						render();
						renderFocus();
					}
				} catch (error) {
					showError(error);
				}
			});
		})
		.catch(() => {
			announce(
				"O armazenamento de estudos está indisponível. Recarregue ou verifique as permissões do navegador.",
				true,
			);
			primary?.replaceChildren(hint("Não foi possível abrir seus estudos."));
		});
}
