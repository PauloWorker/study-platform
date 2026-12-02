export function el<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	contents: (Node | string)[] = [],
	attrs: Record<string, string> = {},
): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	for (const [key, value] of Object.entries(attrs))
		node.setAttribute(key, value);
	node.append(...contents);
	return node;
}
export function button(text: string, run: () => void, primary = false) {
	const node = el("button", [text], {
		type: "button",
		class: `button ${primary ? "primary" : "secondary"} compact`,
	});
	node.addEventListener("click", run);
	return node;
}
export const actions = (...nodes: Node[]) =>
	el("div", nodes, { class: "study-actions" });
export const hint = (text: string) => el("p", [text], { class: "muted" });
export const card = (...nodes: Node[]) =>
	el("article", nodes, { class: "card study-card" });
export type Choice = string | [string, string];
export function select(name: string, choices: readonly Choice[], current = "") {
	const field = el("select", [], { name });
	field.append(
		...choices.map((value) =>
			typeof value === "string"
				? new Option(value, value)
				: new Option(value[1], value[0]),
		),
	);
	if ([...field.options].some((x) => x.value === current))
		field.value = current;
	return field;
}
export function labeled(text: string, field: HTMLElement) {
	return el("label", [text, field], { class: "study-field" });
}
export function input(
	name: string,
	value = "",
	options: Record<string, string> = {},
) {
	return el("input", [], { name, value, maxlength: "120", ...options });
}
export function textarea(name: string, value: string, max: number) {
	return el("textarea", [value], { name, rows: "4", maxlength: String(max) });
}
export function grid(...nodes: Node[]) {
	return el("div", nodes, { class: "study-fields" });
}
export function details(title: string, ...children: Node[]) {
	return el("details", [el("summary", [title]), ...children]);
}
export function getData(form: HTMLFormElement, key: string) {
	return String(new FormData(form).get(key) ?? "").trim();
}
export function progressBar(done: number, total: number, label: string) {
	return el("div", [
		hint(`${label} · ${done}/${total}`),
		el("progress", [], {
			value: String(done),
			max: String(Math.max(total, 1)),
			"aria-label": label,
		}),
	]);
}
