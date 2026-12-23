import "@remit/test-dom";
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { FolderTreeNode } from "./folder-tree-picker.js";
import { MoveDrawer } from "./move-drawer.js";

const folders = [
	{ id: "receipts", label: "Receipts", path: "Receipts" },
	{ id: "travel", label: "Travel", path: "Travel" },
];
const garden = { id: "garden", label: "Garden", path: "Garden" };

let container: HTMLElement;
let root: Root;
let moves: string[];
let confirm: (folder: FolderTreeNode) => void;
let signal: AbortSignal;

const show = (open: boolean) =>
	act(async () =>
		root.render(
			createElement(MoveDrawer, {
				folders,
				open,
				onMove: (id) => moves.push(id),
				onCreateFolder: (_name, aborted) => {
					signal = aborted;
					return new Promise((resolve) => {
						confirm = resolve;
					});
				},
			}),
		),
	);

const makeGarden = async () => {
	const field = container.querySelector("input");
	assert.ok(field);
	await act(async () => {
		Object.getOwnPropertyDescriptor(
			HTMLInputElement.prototype,
			"value",
		)?.set?.call(field, "Garden");
		field.dispatchEvent(new Event("input", { bubbles: true }));
	});
	await act(async () =>
		container
			.querySelector<HTMLElement>('[aria-label="New folder “Garden”"]')
			?.click(),
	);
};

beforeEach(async () => {
	container = document.createElement("div");
	document.body.append(container);
	root = createRoot(container);
	moves = [];
	await show(true);
	await makeGarden();
});

afterEach(async () => {
	await act(async () => root.unmount());
	container.remove();
});

describe("a move into a folder that is still being made", () => {
	it("moves once the folder is there, and takes no other folder meanwhile", async () => {
		const list = container.querySelector('[aria-label="Folders"]');
		assert.equal(list?.hasAttribute("inert"), true);
		await act(async () => confirm(garden));
		assert.deepEqual(moves, ["garden"]);
	});

	it("is called off when the drawer closes", async () => {
		await show(false);
		assert.equal(signal.aborted, true);
		await act(async () => confirm(garden));
		assert.deepEqual(moves, []);
	});

	it("is called off when another email takes the drawer over", async () => {
		await act(async () => root.render(null));
		await act(async () => confirm(garden));
		assert.deepEqual(moves, []);
	});
});
