import {
	allowedParent,
	item,
	newId,
	trackable,
	type Item,
	type StudyData,
} from "./model.js";

export function lookup(data: StudyData, id: string) {
	return data.items.find((entry) => entry.id === id);
}

export function chain(data: StudyData, target: Item) {
	const path: Item[] = [];
	let cursor: Item | undefined = target;
	while (cursor && !path.some((entry) => entry.id === cursor?.id)) {
		path.unshift(cursor);
		cursor = lookup(data, cursor.parent);
	}
	return path;
}

export function descendants(data: StudyData, id: string) {
	const ids = new Set([id]);
	let size = 0;
	while (size !== ids.size) {
		size = ids.size;
		for (const entry of data.items)
			if (ids.has(entry.parent)) ids.add(entry.id);
	}
	return ids;
}

export function requirements(data: StudyData, target: Item) {
	const result = new Set<string>();
	for (const entry of chain(data, target)) {
		for (const id of entry.requires) result.add(id);
	}
	return result;
}

export function missing(data: StudyData, target: Item) {
	return [...requirements(data, target)].filter(
		(id) => lookup(data, id)?.status !== "done",
	);
}

export function verifyLinks(data: StudyData) {
	const byId = new Map(data.items.map((entry) => [entry.id, entry]));
	const effective = new Map<string, Set<string>>();
	const visiting = new Set<string>();
	const visited = new Set<string>();
	for (const entry of data.items) {
		if (
			!allowedParent(entry.kind, byId.get(entry.parent)) ||
			!entry.parent !== (entry.kind === "area")
		)
			throw new Error("O nível escolhido não aceita esse elemento.");
		const req = requirements(data, entry);
		for (const id of req) {
			const target = byId.get(id);
			if (!target || !trackable(target))
				throw new Error(
					"Escolha uma aula ou atividade existente como pré-requisito.",
				);
		}
		effective.set(entry.id, req);
	}
	// Iterative DFS bounds work even for long prerequisite chains loaded from a backup.
	for (const entry of data.items) {
		if (visited.has(entry.id)) continue;
		const stack = [{ id: entry.id, finished: false }];
		while (stack.length) {
			const top = stack.pop();
			if (!top) break;
			if (top.finished) {
				visiting.delete(top.id);
				visited.add(top.id);
				continue;
			}
			if (visited.has(top.id)) continue;
			if (visiting.has(top.id))
				throw new Error("A sequência cria uma dependência circular.");
			visiting.add(top.id);
			stack.push({ id: top.id, finished: true });
			for (const id of effective.get(top.id) ?? [])
				stack.push({ id, finished: false });
		}
	}
}

export function upsert(data: StudyData, value: Item) {
	const previous = lookup(data, value.id);
	if (previous) Object.assign(previous, value);
	else data.items.push(value);
	verifyLinks(data);
}

export function duplicate(data: StudyData, id: string) {
	const ids = descendants(data, id);
	const source = data.items.filter((entry) => ids.has(entry.id));
	if (!source.length) throw new Error("Elemento indisponível.");
	const map = new Map<string, string>(
		source.map((entry) => [entry.id, newId()]),
	);
	for (const entry of source) {
		const copy: Item = {
			...structuredClone(entry),
			id: map.get(entry.id) ?? newId(),
			title:
				entry.id === id ? `${entry.title.slice(0, 112)} (cópia)` : entry.title,
			parent: map.get(entry.parent) ?? entry.parent,
			requires: entry.requires.map((req) => map.get(req) ?? req),
			status: "todo",
			started: null,
			completed: null,
			materials: entry.materials.map((m) => ({ ...m, id: newId() })),
			checklist: entry.checklist.map((c) => ({
				...c,
				id: newId(),
				checked: false,
			})),
		};
		data.items.push(copy);
	}
	const copiedGoals = data.goals
		.filter((goal) => map.has(goal.trail))
		.map((goal) => ({
			...goal,
			id: newId(),
			trail: map.get(goal.trail) ?? goal.trail,
		}));
	data.goals.push(...copiedGoals);
	verifyLinks(data);
}

export function remove(data: StudyData, id: string) {
	const ids = descendants(data, id);
	if (data.active && ids.has(data.active.activity))
		throw new Error("Finalize a sessão antes de excluir a atividade.");
	data.items = data.items.filter((entry) => !ids.has(entry.id));
	for (const entry of data.items)
		entry.requires = entry.requires.filter((req) => !ids.has(req));
	data.goals = data.goals.filter((goal) => !ids.has(goal.trail));
}

export function reorder(data: StudyData, id: string, step: number) {
	const source = lookup(data, id);
	if (!source) return;
	const peers = data.items.filter((entry) => entry.parent === source.parent);
	const other = peers[peers.indexOf(source) + step];
	if (!other) return;
	const a = data.items.indexOf(source),
		b = data.items.indexOf(other);
	[data.items[a], data.items[b]] = [data.items[b], data.items[a]];
}

export function createManual(
	data: StudyData,
	area: string,
	title: string,
	objective: string,
	first: string,
	date: string,
) {
	const parent = lookup(data, area);
	if (parent?.kind !== "area") throw new Error("Escolha uma área.");
	const trail = item("trail", title, area);
	trail.objective = objective;
	trail.date = date;
	data.items.push(trail);
	if (first) data.items.push(item("activity", first, trail.id));
	return trail.id;
}
