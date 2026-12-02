import { actions, button, el, hint, input, labeled } from "./dom.js";
import { editItem, quickPlan } from "./editor.js";
import { empty, localDay, type StudyData } from "./model.js";
import { chain, lookup, missing } from "./planning.js";
import { elapsed, timer, transition } from "./progress.js";
import { localRepository, type StudyRepository } from "./repository.js";
import { maxBackupBytes, parseBackup } from "./validation.js";
import {
	board,
	filterFields,
	goalsView,
	plans,
	recommended,
	schedule,
	stats,
	type Filters,
	type ViewsContext,
} from "./views.js";

const find = (id: string) => document.getElementById(id);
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
	let month = localDay().slice(0, 7);
	let timerOutput: HTMLOutputElement | null = null;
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
	const openPlan = (id: string) => {
		const entry = lookup(data, id);
		if (entry)
			for (const ancestor of chain(data, entry)) expanded.add(ancestor.id);
		list?.replaceChildren(plans(ctx, expanded));
		const target = list.querySelector<HTMLElement>(
			`[data-item="${id}"] summary`,
		);
		target?.focus();
	};
	const ctx: ViewsContext = {
		data: () => data,
		dialog: modal,
		close: () => dialog.close(),
		modify,
		error: showError,
		ask: confirmChange,
		quick: () => quickPlan(ctx, () => editItem(ctx, "trail", ""), openPlan),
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
				session.scrollIntoView({ block: "center" });
				session.querySelector<HTMLButtonElement>("button")?.focus();
				return;
			}
			void modify((d) => timer(d, "start", id), "Sessão iniciada.").then(
				(ok) => {
					if (ok) {
						session.scrollIntoView({ block: "center" });
						session.querySelector<HTMLButtonElement>("button")?.focus();
					}
				},
			);
		},
	};
	const renderDates = () =>
		dates.replaceChildren(
			schedule(ctx, month, (value) => {
				month = value;
				renderDates();
				dates.querySelector("input")?.focus();
			}),
		);
	const renderBoard = () => boardView.replaceChildren(...board(ctx, filters));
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
				if (ok && action === "finish")
					document.getElementById("inicio")?.scrollIntoView();
			});
		session.replaceChildren(
			el("div", [
				el("strong", [active.label]),
				hint(paused ? "Sessão pausada" : "Sessão em andamento"),
			]),
			timerOutput,
			actions(
				setup(paused ? "resume" : "pause", paused ? "Retomar" : "Pausar"),
				setup("finish", "Finalizar sessão"),
			),
		);
		renderClock();
	};
	let rendered = { items: "", data: "", goals: "", active: "" };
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
		const keys = {
			items: JSON.stringify(data.items),
			data: JSON.stringify([data.sessions, data.completions]),
			goals: JSON.stringify(data.goals),
			active: data.active?.activity ?? "",
		};
		const itemsChanged = keys.items !== rendered.items;
		const historyChanged = keys.data !== rendered.data;
		if (itemsChanged || keys.active !== rendered.active)
			rec?.replaceChildren(...recommended(ctx));
		if (itemsChanged) {
			list?.replaceChildren(plans(ctx, expanded));
			fields?.replaceChildren(...filterFields(ctx, filters, renderBoard));
			renderBoard();
			renderDates();
		}
		if (itemsChanged || historyChanged || keys.goals !== rendered.goals)
			goals?.replaceChildren(goalsView(ctx));
		if (itemsChanged || historyChanged) statistics?.replaceChildren(stats(ctx));
		renderSession();
		rendered = keys;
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
			render();
			backups.replaceChildren(
				button("Exportar backup", () => void download()),
				labeled("Importar backup JSON", upload),
			);
			window.setInterval(renderClock, 1000);
			document.addEventListener("visibilitychange", renderClock);
			channel?.addEventListener("message", async () => {
				try {
					const newer = await repository.read();
					if (newer.revision > data.revision) {
						data = newer;
						render();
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
			rec?.replaceChildren(hint("Não foi possível abrir seus estudos."));
		});
}
