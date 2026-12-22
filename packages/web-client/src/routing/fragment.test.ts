import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseOpenPanel } from "./fragment.js";

describe("parseOpenPanel", () => {
	it("opens nothing for a name the app does not know", () => {
		assert.equal(parseOpenPanel("shortcuts"), "shortcuts");
		assert.equal(parseOpenPanel(""), undefined);
		assert.equal(parseOpenPanel("intelligence,shortcuts"), undefined);
		assert.equal(parseOpenPanel("confirm-delete"), undefined);
	});
});
