import { palette, preference } from "./preference.js";

export const storageKey = "study.appearance";
export const presets = {
	Lavanda: "#a892ff",
	Oceano: "#4f9ff4",
	Floresta: "#36bb93",
	Âmbar: "#e5a752",
};

export const options = {
	mode: ["auto", "light", "dark"],
	preview: ["none", "aero-light", "aero-dark"],
	radius: ["soft", "compact", "round"],
	density: ["balanced", "compact", "spacious"],
	text: ["normal", "large", "extra"],
	effects: ["balanced", "economy", "full"],
} as const;

type Choices = { [Key in keyof typeof options]: (typeof options)[Key][number] };
export type Settings = Choices & {
	accent: string;
	saved: { name: string; color: string }[];
};
export const defaults: Settings = {
	mode: "auto",
	preview: "none",
	radius: "soft",
	density: "balanced",
	text: "normal",
	effects: "balanced",
	accent: presets.Lavanda,
	saved: [],
};

export function hex(input: unknown) {
	return typeof input === "string" && /^#[0-9a-f]{6}$/i.test(input.trim())
		? input.trim().toLowerCase()
		: null;
}

export function readSettings(
	raw: string | null,
	legacy: string | null,
): Settings {
	const initial: Settings = {
		...defaults,
		mode: preference(legacy),
		saved: [],
	};
	if (!raw) return initial;
	try {
		const data = JSON.parse(raw);
		if (!data || typeof data !== "object") return initial;
		const clean = Object.fromEntries(
			Object.entries(options).map(([key, allowed]) => [
				key,
				allowed.some((value) => value === data[key])
					? data[key]
					: defaults[key as keyof Choices],
			]),
		) as Choices;
		const saved: Settings["saved"] = [];
		if (Array.isArray(data.saved)) {
			for (const row of data.saved.slice(0, 20)) {
				const name =
					typeof row?.name === "string" ? row.name.trim().slice(0, 36) : "";
				const color = hex(row?.color);
				if (
					name &&
					color &&
					!saved.some((item) => item.name.toLowerCase() === name.toLowerCase())
				)
					saved.push({ name, color });
			}
		}
		return { ...clean, accent: hex(data.accent) ?? defaults.accent, saved };
	} catch {
		return initial;
	}
}

export function currentTheme(settings: Settings, dark: boolean) {
	if (settings.preview === "aero-light") return "light";
	if (settings.preview === "aero-dark") return "dark";
	return palette(settings.mode, dark);
}
