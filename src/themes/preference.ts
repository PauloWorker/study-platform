export function preference(value: string | null) {
	return value === "dark" || value === "light" ? value : "auto";
}
export function palette(
	value: ReturnType<typeof preference>,
	systemDark: boolean,
) {
	return value === "auto" ? (systemDark ? "dark" : "light") : value;
}
