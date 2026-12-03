// Classic script before CSS to apply the saved appearance before first paint.
try {
	const root = document.documentElement;
	const raw = localStorage.getItem("study.appearance");
	const saved = raw ? JSON.parse(raw) : null;
	const legacy = localStorage.getItem("study.theme");
	const mode = saved?.mode ?? legacy;
	const preview = saved?.preview;
	if (preview === "aero-light" || preview === "aero-dark") {
		root.dataset.preview = preview;
		root.dataset.theme = preview === "aero-light" ? "light" : "dark";
	} else if (mode === "light" || mode === "dark") {
		root.dataset.theme = mode;
	}
	for (const [key, values] of [
		["radius", ["soft", "compact", "round"]],
		["density", ["balanced", "compact", "spacious"]],
		["text", ["normal", "large", "extra"]],
		["effects", ["balanced", "economy", "full"]],
	] as const) {
		if (values.some((value) => value === saved?.[key]))
			root.dataset[key] = saved[key];
	}
	if (
		typeof saved?.accent === "string" &&
		/^#[0-9a-f]{6}$/i.test(saved.accent)
	) {
		root.style.setProperty("--accent-input", saved.accent);
		root.toggleAttribute(
			"data-custom-accent",
			saved.accent.toLowerCase() !== "#4f9ff4",
		);
	}
} catch {
	/* Keep the CSS defaults if storage is unavailable. */
}
