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
