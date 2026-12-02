import {
	localDay,
	newId,
	trackable,
	type Active,
	type Goal,
	type Item,
	type SnapshotLabel,
	type Status,
	type StudyData,
} from "./model.js";
import { chain, descendants, lookup, missing } from "./planning.js";

function snapshot(data: StudyData, target: Item): SnapshotLabel {
	const path = chain(data, target);
	return {
		activity: target.id,
		trail: path.find((x) => x.kind === "trail")?.id ?? "",
		area: path[0]?.id ?? "",
		label: target.title,
	};
}

export function transition(
	data: StudyData,
	id: string,
	status: Status,
	override = false,
	now = Date.now(),
) {
	const entry = lookup(data, id);
	if (!entry || !trackable(entry)) throw new Error("Atividade indisponível.");
	if (entry.status === status) return;
	if (status !== "todo" && missing(data, entry).length && !override)
		throw new Error(
			"Há pré-requisitos pendentes. Confirme a exceção para continuar.",
		);
	if (data.active?.activity === id && ["todo", "done"].includes(status))
		throw new Error("Finalize a sessão antes de mudar para esse estado.");
	entry.status = status;
	if (status !== "todo") entry.started ??= now;
	entry.completed = status === "done" ? now : null;
	if (
		status === "done" &&
		entry.kind === "activity" &&
		!data.completions.some((e) => e.activity === id)
	) {
		data.completions.push({
			...snapshot(data, entry),
			type: "activity.completed",
			at: now,
		});
	}
}

export function elapsed(active: Active, now = Date.now()) {
	return (
		active.elapsed +
		(active.runningSince === null ? 0 : Math.max(0, now - active.runningSince))
	);
}

export function timer(
	data: StudyData,
	action: "start" | "pause" | "resume" | "finish",
	id: string,
	now = Date.now(),
) {
	if (action === "start") {
		if (data.active)
			throw new Error("Finalize a sessão atual antes de iniciar outra.");
		const entry = lookup(data, id);
		if (
			!entry ||
			!trackable(entry) ||
			(entry.status === "done" && !reviewDue(entry, localDay(now)))
		)
			throw new Error("Escolha uma aula ou atividade pendente.");
		if (missing(data, entry).length)
			throw new Error("Conclua os pré-requisitos antes de iniciar uma sessão.");
		if (entry.status === "todo") transition(data, id, "doing", false, now);
		if (entry.status === "done") transition(data, id, "review", false, now);
		data.active = {
			...snapshot(data, entry),
			started: now,
			elapsed: 0,
			runningSince: now,
		};
		return;
	}
	const active = data.active;
	if (!active || active.activity !== id)
		throw new Error("A sessão mudou em outra aba.");
	if (action === "pause" && active.runningSince !== null) {
		active.elapsed = elapsed(active, now);
		active.runningSince = null;
	} else if (action === "resume" && active.runningSince === null) {
		active.runningSince = Math.max(active.started, now);
	} else if (action === "finish") {
		const { runningSince, ...record } = active;
		data.sessions.push({
			...record,
			id: newId(),
			ended: Math.max(now, active.started),
			elapsed: elapsed(active, now),
		});
		data.active = null;
	}
}

export function reviewDue(entry: Item, day = localDay()) {
	return (
		entry.status === "done" &&
		Boolean(entry.review) &&
		entry.review <= day &&
		entry.completed !== null &&
		localDay(entry.completed) < entry.review
	);
}

export function progress(data: StudyData, id: string) {
	const ids = descendants(data, id);
	const activities = data.items.filter(
		(entry) => ids.has(entry.id) && entry.kind === "activity",
	);
	return {
		total: activities.length,
		done: activities.filter((entry) => entry.status === "done").length,
	};
}

export function periodStart(period: Goal["period"], now: number) {
	const date = new Date(now);
	date.setHours(0, 0, 0, 0);
	if (period === "Semanal")
		date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
	if (period === "Mensal") date.setDate(1);
	return date.getTime();
}

export function goalProgress(data: StudyData, goal: Goal, now = Date.now()) {
	const start = periodStart(goal.period, now);
	const belongs = (trail: string, activity: string) => {
		const entry = lookup(data, activity);
		const current = entry
			? chain(data, entry).find((x) => x.kind === "trail")?.id
			: trail;
		return !goal.trail || current === goal.trail;
	};
	if (goal.measure === "Atividades")
		return data.completions.filter(
			(e) => e.at >= start && e.at <= now && belongs(e.trail, e.activity),
		).length;
	const ms = data.sessions
		.filter(
			(s) => s.ended >= start && s.ended <= now && belongs(s.trail, s.activity),
		)
		.reduce((sum, s) => sum + s.elapsed, 0);
	return Math.floor(ms / 60_000);
}

export function calendar(data: StudyData) {
	return data.items
		.flatMap((entry) => [
			{
				day: entry.date,
				label: entry.kind === "trail" ? "Início" : "Planejada",
				entry,
			},
			{ day: entry.deadline, label: "Prazo", entry },
			{ day: entry.review, label: "Revisão", entry },
		])
		.filter((x) => x.day)
		.sort(
			(a, b) =>
				a.day.localeCompare(b.day) ||
				a.entry.title.localeCompare(b.entry.title, "pt-BR"),
		);
}

export function recommendations(data: StudyData, day = localDay()) {
	const rank: Record<Item["priority"], number> = {
		Alta: 0,
		Normal: 1,
		Baixa: 2,
	};

	const weekday = (new Date(`${day}T12:00:00`).getDay() + 6) % 7;
	const candidates = data.items
		.flatMap((entry) => {
			const due = reviewDue(entry, day);
			if (
				entry.kind !== "activity" ||
				(entry.status === "done" && !due) ||
				missing(data, entry).length
			)
				return [];
			const trail = chain(data, entry).find((x) => x.kind === "trail");
			if (trail?.date && trail.date > day && entry.status !== "doing")
				return [];
			const urgency =
				[
					entry.deadline,
					entry.status === "review" || due ? entry.review : "",
					entry.date,
					trail?.deadline ?? "",
				]
					.filter(Boolean)
					.sort()[0] ?? "9999-12-31";
			const fits =
				trail &&
				(!trail.days.includes(weekday) || entry.minutes > trail.dailyMinutes)
					? 1
					: 0;
			const current =
				entry.id === data.active?.activity
					? 0
					: entry.status === "doing"
						? 1
						: 2;
			return [
				{
					entry,
					urgency,
					fits,
					current,
					priority: rank[entry.priority],
					trailPriority: rank[trail?.priority ?? "Normal"],
				},
			];
		})
		.sort(
			(a, b) =>
				a.current - b.current ||
				a.urgency.localeCompare(b.urgency) ||
				a.priority - b.priority ||
				a.trailPriority - b.trailPriority ||
				a.fits - b.fits ||
				a.entry.minutes - b.entry.minutes,
		)
		.map((x) => x.entry);

	const selected: Item[] = [];
	for (const entry of candidates)
		if (!selected.some((x) => x.complexity === entry.complexity))
			selected.push(entry);
	return [
		...selected,
		...candidates.filter((x) => !selected.includes(x)),
	].slice(0, 3);
}
