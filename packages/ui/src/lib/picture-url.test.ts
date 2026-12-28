import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { JSDOM } from "jsdom";
import { photoUrl, pictureUrl } from "./picture-url.js";

const { window } = new JSDOM();
globalThis.FileReader = window.FileReader;
const blob = (type: string): Blob => new window.Blob(["picture"], { type });

describe("the address of a picture", () => {
	it("points at the photo itself", async (t) => {
		t.mock.method(URL, "createObjectURL", () => "blob:photo");
		for (const type of ["image/png", "image/jpeg", "image/jpg", "image/webp"]) {
			assert.equal(photoUrl(blob(type)), "blob:photo");
			assert.equal(await pictureUrl(blob(type)), "blob:photo");
		}
	});

	it("holds every other picture", async (t) => {
		const made = t.mock.method(URL, "createObjectURL", () => "blob:photo");
		const content = Buffer.from("picture").toString("base64");
		for (const type of ["image/svg+xml", "image/tiff"]) {
			assert.equal(photoUrl(blob(type)), "");
			assert.equal(
				await pictureUrl(blob(type)),
				`data:${type};base64,${content}`,
			);
		}
		assert.match(await pictureUrl(blob("")), /^data:/);
		assert.equal(made.mock.callCount(), 0);
	});
});
