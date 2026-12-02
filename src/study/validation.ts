import {
	complexities,
	depths,
	kinds,
	measures,
	mediaKinds,
	periods,
	priorities,
	safeUrl,
	states,
	trackable,
	type StudyData,
} from "./model.js";
import { lookup, verifyLinks } from "./planning.js";

export const maxBackupBytes = 4_000_000;
function fail(): never {
	throw new Error(
		"Dados de estudo inválidos ou versão de backup incompatível.",
	);
}
function obj(value: unknown): Record<string, unknown> {
	if (!value || typeof value !== "object" || Array.isArray(value))
		return fail();
	return value as Record<string, unknown>;
}
function str(value: unknown, max = 120, required = false): string {
	if (
		typeof value !== "string" ||
		value.length > max ||
		(required && !value.trim())
	)
		return fail();
	return value;
}
function num(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): number {
	if (
		typeof value !== "number" ||
		!Number.isSafeInteger(value) ||
		value < min ||
		value > max
	)
		return fail();
	return value;
}
function nullable(value: unknown) {
	return value === null ? null : num(value);
}
function pick<T extends string>(value: unknown, values: readonly T[]): T {
	const selected = values.find((x) => x === value);
	return selected ?? fail();
}
function list<T>(value: unknown, limit: number, map: (x: unknown) => T): T[] {
	if (!Array.isArray(value) || value.length > limit) return fail();
	return value.map(map);
}
function id(value: unknown) {
	const text = str(value, 36, true);
	if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(text))
		return fail();
	return text;
}
function optionalId(value: unknown) {
	return value === "" ? "" : id(value);
}
function date(value: unknown) {
	const text = str(value, 10);
	if (!text) return text;
	if (!/^\d{4}-\d\d-\d\d$/.test(text)) return fail();
	const ms = Date.parse(text);
	if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== text)
		return fail();
	return text;
}
function unique<T>(value: T[], key: (entry: T) => string) {
	if (new Set(value.map(key)).size !== value.length) return fail();
	return value;
}
function label(x: Record<string, unknown>) {
	return {
		activity: id(x.activity),
		trail: id(x.trail),
		area: id(x.area),
		label: str(x.label, 120, true),
	};
}

export function validate(value: unknown): StudyData {
	const x = obj(value);
	if (x.version !== 1) return fail();
	const data: StudyData = {
		version: 1,
		revision: num(x.revision),
		items: unique(
			list(x.items, 2000, (value) => {
				const i = obj(value);
				const start = date(i.date),
					deadline = date(i.deadline);
				if (start && deadline && start > deadline)
					throw new Error("A data planejada precisa vir antes do prazo.");
				return {
					id: id(i.id),
					parent: optionalId(i.parent),
					kind: pick(i.kind, kinds),
					title: str(i.title, 120, true),
					description: str(i.description, 3000),
					objective: str(i.objective, 3000),
					content: str(i.content, 20000),
					notes: str(i.notes, 12000),
					complexity: pick(i.complexity, complexities),
					priority: pick(i.priority, priorities),
					depth: pick(i.depth, depths),
					knowledge: pick(i.knowledge, complexities),
					minutes: num(i.minutes, 1, 1440),
					dailyMinutes: num(i.dailyMinutes, 1, 1440),
					days: unique(
						list(i.days, 7, (v) => num(v, 0, 6)),
						String,
					),
					date: start,
					deadline,
					review: date(i.review),
					status: pick(i.status, states),
					started: nullable(i.started),
					completed: nullable(i.completed),
					requires: unique(list(i.requires, 100, id), String),
					materials: unique(
						list(i.materials, 60, (value) => {
							const m = obj(value);
							const url = safeUrl(str(m.url, 2048, true));
							if (!url)
								throw new Error("Use links HTTP ou HTTPS sem credenciais.");
							return {
								id: id(m.id),
								kind: pick(m.kind, mediaKinds),
								title: str(m.title, 120, true),
								url,
							};
						}),
						(m) => m.id,
					),
					checklist: unique(
						list(i.checklist, 100, (value) => {
							const c = obj(value);
							if (typeof c.checked !== "boolean") return fail();
							return {
								id: id(c.id),
								title: str(c.title, 120, true),
								checked: c.checked,
							};
						}),
						(c) => c.id,
					),
				};
			}),
			(i) => i.id,
		),
		goals: unique(
			list(x.goals, 200, (value) => {
				const g = obj(value);
				return {
					id: id(g.id),
					title: str(g.title, 120, true),
					trail: optionalId(g.trail),
					measure: pick(g.measure, measures),
					period: pick(g.period, periods),
					target: num(g.target, 1, 100000),
				};
			}),
			(g) => g.id,
		),
		sessions: unique(
			list(x.sessions, 12000, (value) => {
				const s = obj(value),
					started = num(s.started);
				return {
					...label(s),
					id: id(s.id),
					started,
					ended: num(s.ended, started),
					elapsed: num(s.elapsed),
				};
			}),
			(s) => s.id,
		),
		completions: unique(
			list(x.completions, 12000, (value) => {
				const c = obj(value);
				if (c.type !== "activity.completed") return fail();
				return {
					...label(c),
					type: "activity.completed" as const,
					at: num(c.at),
				};
			}),
			(c) => c.activity,
		),
		active: null,
	};
	if (x.active !== null) {
		const a = obj(x.active);
		const context = label(a),
			target = lookup(data, context.activity);
		if (!target || !trackable(target) || target.status === "done")
			return fail();
		const started = num(a.started);
		data.active = {
			...context,
			started,
			elapsed: num(a.elapsed),
			runningSince:
				a.runningSince === null ? null : num(a.runningSince, started),
		};
	}
	for (const goal of data.goals)
		if (goal.trail && lookup(data, goal.trail)?.kind !== "trail") return fail();
	for (const entry of data.items) {
		if (entry.kind === "trail" && !entry.days.length)
			throw new Error("Selecione pelo menos um dia disponível.");
		if ((entry.status === "done") !== (entry.completed !== null)) return fail();
		if (entry.status !== "todo" && entry.started === null) return fail();
		if (
			entry.completed !== null &&
			(entry.started === null || entry.completed < entry.started)
		)
			return fail();
	}
	verifyLinks(data);
	if (
		new TextEncoder().encode(JSON.stringify(data)).byteLength > maxBackupBytes
	)
		throw new Error(
			"Limite de armazenamento do protótipo atingido. Exporte um backup.",
		);
	return data;
}

export function parseBackup(text: string) {
	if (new TextEncoder().encode(text).byteLength > maxBackupBytes)
		throw new Error("Backup acima do limite de 4 MB.");
	let value: unknown;
	try {
		value = JSON.parse(text);
	} catch {
		throw new Error("O arquivo não contém JSON válido.");
	}
	return validate(value);
}
