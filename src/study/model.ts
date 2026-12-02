export const kinds = [
	"area",
	"trail",
	"stage",
	"module",
	"lesson",
	"activity",
] as const;
export type Kind = (typeof kinds)[number];
export const kindName: Record<Kind, string> = {
	area: "Área",
	trail: "Trilha",
	stage: "Etapa",
	module: "Módulo",
	lesson: "Aula",
	activity: "Atividade",
};
export const states = ["todo", "doing", "review", "done"] as const;
export type Status = (typeof states)[number];
export const statusName: Record<Status, string> = {
	todo: "A fazer",
	doing: "Estudando",
	review: "Em revisão",
	done: "Concluído",
};
export const complexities = [
	"Essencial",
	"Intermediário",
	"Intensivo",
] as const;
export const priorities = ["Baixa", "Normal", "Alta"] as const;
export const depths = ["Introdução", "Prática", "Aprofundamento"] as const;
export const mediaKinds = [
	"Imagem",
	"Link",
	"Vídeo",
	"Documentação",
	"Exercício",
] as const;
export const weekdays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
export const periods = ["Diária", "Semanal", "Mensal"] as const;
export const measures = ["Minutos", "Atividades"] as const;
export type PlanMode = "manual" | "assisted" | "automatic";
export interface PlanInput {
	title: string;
	objective: string;
	description: string;
	knowledge: (typeof complexities)[number];
	start: string;
	deadline: string;
	days: number[];
	minutes: number;
}
export interface PlanDraft {
	mode: PlanMode;
	plan: PlanInput;
	children: Omit<Item, "id">[];
}

export interface Item {
	id: string;
	parent: string;
	kind: Kind;
	title: string;
	description: string;
	objective: string;
	content: string;
	notes: string;
	materials: {
		id: string;
		kind: (typeof mediaKinds)[number];
		title: string;
		url: string;
	}[];
	checklist: { id: string; title: string; checked: boolean }[];
	complexity: (typeof complexities)[number];
	priority: (typeof priorities)[number];
	depth: (typeof depths)[number];
	minutes: number;
	date: string;
	deadline: string;
	review: string;
	knowledge: (typeof complexities)[number];
	days: number[];
	dailyMinutes: number;
	requires: string[];
	status: Status;
	started: number | null;
	completed: number | null;
}
export interface SnapshotLabel {
	activity: string;
	trail: string;
	area: string;
	label: string;
}
export type Session = SnapshotLabel & {
	id: string;
	started: number;
	ended: number;
	elapsed: number;
};
export type Completion = SnapshotLabel & {
	at: number;
	type: "activity.completed";
};
export type Active = SnapshotLabel & {
	started: number;
	elapsed: number;
	runningSince: number | null;
};
export interface Goal {
	id: string;
	title: string;
	trail: string;
	period: (typeof periods)[number];
	measure: (typeof measures)[number];
	target: number;
}
export interface StudyData {
	version: 1;
	revision: number;
	items: Item[];
	goals: Goal[];
	sessions: Session[];
	completions: Completion[];
	active: Active | null;
}
export const newId = () => crypto.randomUUID();
export function item(kind: Kind, title: string, parent: string): Item {
	return {
		id: newId(),
		parent,
		kind,
		title,
		description: "",
		objective: "",
		content: "",
		notes: "",
		materials: [],
		checklist: [],
		complexity: "Essencial",
		priority: "Normal",
		depth: "Introdução",
		minutes: 25,
		date: "",
		deadline: "",
		review: "",
		knowledge: "Essencial",
		days: [0, 1, 2, 3, 4],
		dailyMinutes: 45,
		requires: [],
		status: "todo",
		started: null,
		completed: null,
	};
}
export function empty(): StudyData {
	return {
		version: 1,
		revision: 0,
		items: [
			"Tecnologia da Informação",
			"Programação",
			"Inteligência Artificial",
			"Faculdade",
		].map((title) => item("area", title, "")),
		goals: [],
		sessions: [],
		completions: [],
		active: null,
	};
}
export const trackable = (entry: Item) =>
	entry.kind === "activity" || entry.kind === "lesson";
export const isActivity = (entry: Item) => entry.kind === "activity";
export function allowedParent(kind: Kind, parent?: Item) {
	if (kind === "area") return !parent;
	if (!parent) return false;
	if (kind === "activity")
		return parent.kind !== "area" && parent.kind !== "activity";
	if (kind === "lesson")
		return ["trail", "stage", "module"].includes(parent.kind);
	if (kind === "module") return ["trail", "stage"].includes(parent.kind);
	return kinds.indexOf(kind) === kinds.indexOf(parent.kind) + 1;
}
export function safeUrl(value: string): string | null {
	try {
		const parsed = new URL(value);
		return ["http:", "https:"].includes(parsed.protocol) &&
			!parsed.username &&
			!parsed.password
			? parsed.href
			: null;
	} catch {
		return null;
	}
}
export const labelDate = (value: string) =>
	value ? value.split("-").reverse().join("/") : "Sem data";
export function localDay(now = Date.now()) {
	const date = new Date(now);
	return [
		date.getFullYear(),
		String(date.getMonth() + 1).padStart(2, "0"),
		String(date.getDate()).padStart(2, "0"),
	].join("-");
}
