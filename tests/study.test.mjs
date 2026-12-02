import assert from "node:assert/strict";
import test from "node:test";
import { empty, item, newId, safeUrl } from "../dist/js/study/model.js";
import {
	createManual,
	duplicate,
	lookup,
	missing,
	remove,
	reorder,
	verifyLinks,
} from "../dist/js/study/planning.js";
import {
	calendar,
	elapsed,
	goalProgress,
	progress,
	recommendations,
	timer,
	transition,
} from "../dist/js/study/progress.js";
import { parseBackup, validate } from "../dist/js/study/validation.js";

function fixture() {
	const data = empty();
	const area = data.items[0].id;
	const trail = createManual(
		data,
		area,
		"Plano",
		"Finalizar curso",
		"Introdução",
		"2026-12-01",
	);
	const first = data.items.find((x) => x.kind === "activity");
	const stage = item("stage", "Etapa", trail),
		module = item("module", "Módulo", stage.id),
		lesson = item("lesson", "Aula", module.id),
		second = item("activity", "Prática", lesson.id);
	second.requires = [first.id];
	second.complexity = "Intermediário";
	second.deadline = "2026-12-04";
	data.items.push(stage, module, lesson, second);
	return { data, trail, area, first, stage, module, lesson, second };
}

test("dependências herdadas, referências ausentes e ciclos são validados", () => {
	const { data, first, second, lesson } = fixture();
	assert.deepEqual(missing(data, second), [first.id]);
	first.requires = [second.id];
	assert.throws(() => verifyLinks(data), /circular/);
	first.requires = [];
	lesson.requires = [second.id];
	assert.throws(() => verifyLinks(data), /circular/);
	lesson.requires = [newId()];
	assert.throws(() => validate(data), /pré-requisito/);
	lesson.requires = [];
	assert.doesNotThrow(() => validate(data));
});

test("ordenação, cópia, conclusão idempotente e remoção mantêm os vínculos corretos", () => {
	const { data, trail, area, first, second } = fixture();
	const date = Date.parse("2026-12-03T12:00:00");
	transition(data, first.id, "done", false, date);
	transition(data, first.id, "todo", false, date + 1);
	transition(data, first.id, "done", false, date + 2);
	assert.equal(data.completions.length, 1);
	assert.deepEqual(progress(data, trail), { done: 1, total: 2 });
	reorder(data, first.id, 1);
	assert.equal(lookup(data, first.id).started, date);
	duplicate(data, trail);
	const copiedTrail = data.items.find(
		(x) => x.kind === "trail" && x.id !== trail,
	);
	const copiedFirst = data.items.find(
		(x) => x.parent === copiedTrail.id && x.kind === "activity",
	);
	const copiedSecond = data.items.find(
		(x) => x.title === second.title && x.id !== second.id,
	);
	assert.deepEqual(copiedSecond.requires, [copiedFirst.id]);
	assert.equal(copiedFirst.started, null);
	assert.equal(copiedTrail.parent, area);
	remove(data, first.id);
	assert.deepEqual(second.requires, []);
	assert.equal(data.completions[0].activity, first.id);
	assert.doesNotThrow(() => validate(data));
});

test("Kanban bloqueia uma transição sem confirmação e recomenda com prazo e complexidade", () => {
	const { data, first, second, trail } = fixture();
	const third = item("activity", "Revisão", trail);
	third.priority = "Alta";
	third.complexity = "Intensivo";
	third.status = "review";
	third.started = 1;
	third.review = "2026-12-02";
	data.items.push(third);
	assert.throws(() => transition(data, second.id, "doing"), /pré-requisitos/);
	transition(data, second.id, "review", true);
	assert.deepEqual(
		recommendations(data, "2026-12-03").map((x) => x.title),
		["Revisão", "Introdução"],
	);
	transition(data, first.id, "done");
	assert.deepEqual(
		recommendations(data, "2026-12-03").map((x) => x.title),
		["Revisão", "Prática"],
	);
	assert.deepEqual(
		calendar(data).map((x) => x.label),
		["Início", "Revisão", "Prazo"],
	);
});

test("cronômetro recupera timestamps, pausa e registra metas por trilha e período", () => {
	const { data, first, trail } = fixture();
	const now = new Date(2026, 11, 3, 14).getTime();
	timer(data, "start", first.id, now);
	assert.throws(() => remove(data, trail), /Finalize/);
	assert.equal(elapsed(data.active, now + 180_000), 180_000);
	timer(data, "pause", first.id, now + 180_000);
	const resumed = parseBackup(JSON.stringify(data));
	assert.equal(elapsed(resumed.active, now + 300_000), 180_000);
	timer(resumed, "resume", first.id, now + 300_000);
	timer(resumed, "finish", first.id, now + 420_000);
	transition(resumed, first.id, "done", false, now + 420_001);
	for (const period of ["Diária", "Semanal", "Mensal"]) {
		assert.equal(
			goalProgress(
				resumed,
				{ trail, period, measure: "Minutos" },
				now + 420_002,
			),
			5,
		);
		assert.equal(
			goalProgress(
				resumed,
				{ trail, period, measure: "Atividades" },
				now + 420_002,
			),
			1,
		);
	}
	assert.equal(resumed.active, null);
	assert.equal(resumed.sessions.length, 1);
});

test("backup rejeita versão, tipo, datas impossíveis, duplicatas e URLs inseguras", () => {
	const { data, first } = fixture();
	assert.throws(() => parseBackup("{"), /JSON/);
	assert.throws(() => validate({ ...data, version: 2 }), /versão/);
	assert.throws(
		() => validate({ ...data, items: [...data.items, first] }),
		/inválidos/,
	);
	first.date = "2026-02-30";
	assert.throws(() => validate(data), /inválidos/);
	first.date = "";
	first.materials = [
		{ id: newId(), kind: "Link", title: "Link", url: "javascript:alert(1)" },
	];
	assert.throws(() => validate(data), /HTTP/);
	assert.equal(safeUrl("https://user:secret@example.com"), null);
	assert.equal(
		safeUrl("https://example.com/video"),
		"https://example.com/video",
	);
});

test("revisão agendada reaparece no prazo sem repetir a conclusão", () => {
	const { data, first } = fixture();
	first.review = "2026-12-06";
	const original = new Date(2026, 11, 3, 12).getTime();
	const due = new Date(2026, 11, 6, 12).getTime();
	transition(data, first.id, "done", false, original);
	assert.ok(!recommendations(data, "2026-12-05").includes(first));
	assert.ok(recommendations(data, "2026-12-06").includes(first));
	timer(data, "start", first.id, due);
	assert.equal(first.status, "review");
	timer(data, "finish", first.id, due + 60_000);
	transition(data, first.id, "done", false, due + 60_001);
	assert.equal(data.completions.length, 1);
	assert.ok(!recommendations(data, "2026-12-06").includes(first));
});
