import assert from "node:assert/strict";
import test from "node:test";
import { preference, palette } from "../dist/js/themes/preference.js";
test("preferência ausente ou inválida acompanha o sistema", () => {
	for (const value of [null, "", "sepia"])
		assert.equal(preference(value), "auto");
	assert.equal(palette("auto", true), "dark");
	assert.equal(palette("auto", false), "light");
});
test("a escolha explícita prevalece sobre o sistema", () => {
	assert.equal(palette(preference("light"), true), "light");
	assert.equal(palette(preference("dark"), false), "dark");
});

import { currentTheme, hex, readSettings } from "../dist/js/themes/settings.js";

test("normaliza preferências antigas, inválidas e paletas duplicadas", () => {
	assert.equal(readSettings(null, "dark").mode, "dark");
	assert.equal(readSettings("{", "light").mode, "light");
	assert.equal(hex("#ABC123"), "#abc123");
	assert.equal(hex("url(x)"), null);
	const settings = readSettings(
		JSON.stringify({
			mode: "unknown",
			effects: "economy",
			accent: "#00000z",
			saved: [
				{ name: " Verde ", color: "#00AB00" },
				{ name: "verde", color: "#ffffff" },
				{ name: "inválida", color: "blue" },
			],
		}),
		null,
	);
	assert.equal(settings.mode, "auto");
	assert.equal(settings.effects, "economy");
	assert.equal(settings.accent, "#4f9ff4");
	assert.deepEqual(settings.saved, [{ name: "Verde", color: "#00ab00" }]);
});

test("uma prévia Aero usa seu próprio esquema", () => {
	assert.equal(
		currentTheme(
			readSettings('{"mode":"dark","preview":"aero-light"}', null),
			true,
		),
		"light",
	);
	assert.equal(
		currentTheme(
			readSettings('{"mode":"light","preview":"aero-dark"}', null),
			false,
		),
		"dark",
	);
});
