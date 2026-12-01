import { palette, preference } from "../themes/preference.js";

const selector = document.querySelector<HTMLSelectElement>("#theme");
const system = matchMedia("(prefers-color-scheme: dark)");
if (selector) {
	let stored = null;
	try {
		stored = localStorage.getItem("study.theme");
	} catch {
		/* private browsing */
	}
	selector.value = preference(stored);
	const apply = () => {
		document.documentElement.dataset.theme = palette(
			preference(selector.value),
			system.matches,
		);
	};
	selector.addEventListener("change", () => {
		apply();
		try {
			localStorage.setItem("study.theme", selector.value);
		} catch {
			/* session only */
		}
	});
	system.addEventListener("change", apply);
	apply();
}
