import {
	currentTheme,
	defaults,
	hex,
	options,
	presets,
	readSettings,
	storageKey,
} from "../themes/settings.js";

const root = document.documentElement;
const system = matchMedia("(prefers-color-scheme: dark)");
const form = document.querySelector<HTMLFormElement>("#preferences");
const picker = document.querySelector<HTMLInputElement>("#accent-picker");
const code = document.querySelector<HTMLInputElement>("#accent-hex");
const select = document.querySelector<HTMLSelectElement>("#palette-choice");
const saved = document.querySelector<HTMLOptGroupElement>("#saved-palettes");
const preset = document.querySelector<HTMLOptGroupElement>("#presets");
const notice = document.querySelector<HTMLElement>("#notice");
const colorHelp = document.querySelector<HTMLElement>("#color-help");
const saveDialog = document.querySelector<HTMLDialogElement>("#save-dialog");
const saveForm = document.querySelector<HTMLFormElement>("#save-form");
const saveError = document.querySelector<HTMLElement>("#save-error");

if (
	form &&
	picker &&
	code &&
	select &&
	saved &&
	preset &&
	notice &&
	colorHelp &&
	saveDialog &&
	saveForm &&
	saveError
) {
	const browserSettings = () => {
		try {
			return readSettings(
				localStorage.getItem(storageKey),
				localStorage.getItem("study.theme"),
			);
		} catch {
			return readSettings(null, null);
		}
	};
	let settings = browserSettings();
	const announce = (message: string) => {
		notice.hidden = false;
		notice.textContent = message;
	};
	const save = () => {
		try {
			localStorage.setItem(storageKey, JSON.stringify(settings));
			return true;
		} catch {
			announce(
				"A preferência vale até fechar a página. O navegador bloqueou o armazenamento.",
			);
			return false;
		}
	};
	const apply = () => {
		root.dataset.theme = currentTheme(settings, system.matches);
		for (const key of Object.keys(options) as (keyof typeof options)[]) {
			if (key !== "mode") root.dataset[key] = settings[key];
		}
		root.style.setProperty("--accent-input", settings.accent);
		root.toggleAttribute(
			"data-custom-accent",
			settings.accent !== defaults.accent,
		);
	};
	const colorError = (invalid: boolean) => {
		if (invalid) code.setAttribute("aria-invalid", "true");
		else code.removeAttribute("aria-invalid");
		colorHelp.classList.toggle("error", invalid);
		colorHelp.textContent = invalid
			? "Digite seis dígitos no formato #RRGGBB."
			: "Use #RRGGBB. O contraste da cor principal se ajusta ao tema.";
	};
	const syncColor = () => {
		picker.value = code.value = settings.accent;
		colorError(false);
		const matchingSaved = settings.saved.findIndex(
			(entry) => entry.color === settings.accent,
		);
		const matchingPreset = Object.values(presets).indexOf(settings.accent);
		select.value =
			matchingSaved >= 0
				? `saved-${matchingSaved}`
				: matchingPreset >= 0
					? `preset-${matchingPreset}`
					: "";
	};
	const updateList = () => {
		saved.replaceChildren(
			...settings.saved.map(({ name }, i) => new Option(name, `saved-${i}`)),
		);
	};
	const sync = () => {
		for (const key of Object.keys(options) as (keyof typeof options)[]) {
			const field = form.elements.namedItem(key);
			if (field instanceof HTMLSelectElement) field.value = settings[key];
		}
		updateList();
		syncColor();
		apply();
	};
	const changeColor = (value: string) => {
		const color = hex(value);
		if (!color) {
			colorError(true);
			return;
		}
		settings.accent = color;
		syncColor();
		apply();
		save();
	};
	preset.replaceChildren(
		...Object.keys(presets).map((name, i) => new Option(name, `preset-${i}`)),
	);
	form.addEventListener("submit", (event) => event.preventDefault());
	form.addEventListener("change", (event) => {
		const field = event.target;
		if (
			!(field instanceof HTMLSelectElement) ||
			!Object.hasOwn(options, field.name)
		)
			return;
		settings = readSettings(
			JSON.stringify({ ...settings, [field.name]: field.value }),
			null,
		);
		sync();
		save();
	});
	picker.addEventListener("input", () => changeColor(picker.value));
	code.addEventListener("input", () => {
		if (hex(code.value)) changeColor(code.value);
		else if (code.value.length === 7 || code.hasAttribute("aria-invalid"))
			colorError(true);
	});
	code.addEventListener("change", () => changeColor(code.value));
	select.addEventListener("change", () => {
		const index = Number(select.value.split("-")[1]);
		const color = select.value.startsWith("saved-")
			? settings.saved[index]?.color
			: Object.values(presets)[index];
		if (color) {
			const selected = select.value;
			changeColor(color);
			select.value = selected;
		} else code.focus();
	});
	document.querySelector("#restore")?.addEventListener("click", () => {
		settings = { ...defaults, saved: settings.saved };
		sync();
		if (save()) announce("Aparência padrão restaurada.");
	});
	document.querySelector("#open-save")?.addEventListener("click", () => {
		saveForm.reset();
		saveError.textContent = "";
		saveDialog.showModal();
	});
	saveForm.addEventListener("submit", (event) => {
		if (
			event.submitter instanceof HTMLButtonElement &&
			event.submitter.formMethod === "dialog"
		)
			return;
		event.preventDefault();
		const name = String(new FormData(saveForm).get("paletteName") ?? "").trim();
		if (!name) {
			saveError.textContent = "Informe um nome para a paleta.";
			return;
		}
		if (
			settings.saved.some(
				(entry) => entry.name.toLowerCase() === name.toLowerCase(),
			)
		) {
			saveError.textContent = "Já existe uma paleta com esse nome.";
			return;
		}
		if (settings.saved.length >= 20) {
			saveError.textContent = "Limite de 20 paletas salvas.";
			return;
		}
		settings.saved = [...settings.saved, { name, color: settings.accent }];
		updateList();
		select.value = `saved-${settings.saved.length - 1}`;
		saveDialog.close();
		if (save()) announce(`Paleta “${name}” salva.`);
	});
	system.addEventListener("change", apply);
	sync();
}

const appearance = document.getElementById("appearance-previews");
if (form && appearance) {
	const groups: [string, string, [string, string][]][] = [
		[
			"mode",
			"Tema",
			[
				["light", "Claro"],
				["dark", "Escuro"],
				["auto", "Automático"],
			],
		],
		[
			"preview",
			"Acabamento",
			[
				["none", "Blue Focus"],
				["aero-light", "Aero Light"],
				["aero-dark", "Aero Dark"],
			],
		],
		[
			"density",
			"Densidade visual",
			[
				["compact", "Compacta"],
				["balanced", "Equilibrada"],
				["spacious", "Espaçosa"],
			],
		],
		[
			"radius",
			"Cantos",
			[
				["compact", "Discreto"],
				["soft", "Suave"],
				["round", "Amplo"],
			],
		],
		[
			"effects",
			"Efeitos",
			[
				["economy", "Econômico"],
				["balanced", "Equilibrado"],
				["full", "Completo"],
			],
		],
	];
	const sync = () => {
		for (const control of appearance.querySelectorAll<HTMLButtonElement>(
			"button[data-choice]",
		)) {
			const field =
				control.dataset.field === "palette"
					? select
					: form.elements.namedItem(control.dataset.field ?? "");
			control.setAttribute(
				"aria-pressed",
				String(
					field instanceof HTMLSelectElement &&
						field.value === control.dataset.choice,
				),
			);
		}
	};
	const advanced = document.createElement("details");
	advanced.className = "appearance-more";
	const disclosure = document.createElement("summary");
	disclosure.textContent = "Densidade, cantos e efeitos";
	advanced.append(disclosure);

	for (const [field, label, options] of groups) {
		const group = document.createElement("fieldset");
		const name = document.createElement("legend");
		name.textContent = label;
		const choices = document.createElement("div");
		choices.className = "appearance-options";
		for (const [value, text] of options) {
			const control = document.createElement("button");
			control.type = "button";
			control.className = "appearance-choice";
			control.dataset.field = field;
			control.dataset.choice = value;
			const sample = document.createElement("span");
			sample.className = "appearance-sample";
			sample.setAttribute("aria-hidden", "true");
			sample.append(
				document.createElement("i"),
				document.createElement("i"),
				document.createElement("i"),
			);
			control.append(sample, text);
			control.addEventListener("click", () => {
				const setting = form.elements.namedItem(field);
				if (!(setting instanceof HTMLSelectElement)) return;
				setting.value = value;
				setting.dispatchEvent(new Event("change", { bubbles: true }));
				sync();
			});
			choices.append(control);
		}
		group.append(name, choices);
		if (field === "mode" || field === "preview") appearance.append(group);
		else advanced.append(group);
	}
	const paletteGroup = document.createElement("fieldset");
	const paletteLabel = document.createElement("legend");
	paletteLabel.textContent = "Paletas";
	const paletteOptions = document.createElement("div");
	paletteOptions.className = "appearance-options";
	for (const [index, [name, color]] of Object.entries(presets).entries()) {
		const control = document.createElement("button");
		control.type = "button";
		control.className = "appearance-choice";
		control.dataset.field = "palette";
		control.dataset.choice = `preset-${index}`;
		const sample = document.createElement("span");
		sample.className = "appearance-sample palette-swatch";
		sample.style.backgroundColor = color;
		sample.setAttribute("aria-hidden", "true");
		control.append(sample, name);
		control.addEventListener("click", () => {
			if (!select) return;
			select.value = `preset-${index}`;
			select.dispatchEvent(new Event("change", { bubbles: true }));
			sync();
		});
		paletteOptions.append(control);
	}
	paletteGroup.append(paletteLabel, paletteOptions);
	appearance.append(paletteGroup, advanced);

	form.addEventListener("change", sync);
	code?.addEventListener("input", sync);
	picker?.addEventListener("input", sync);
	saveForm?.addEventListener("submit", sync);
	document.getElementById("restore")?.addEventListener("click", sync);
	sync();
}
