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
	{ id: "hotels", label: "Hotels", path: "Travel/Hotels" },
	{ id: "trash", label: "Trash", path: "Deleted Messages", messageCount: 1204 },
	{ id: "old-trash", label: "Trash", path: "Trash", messageCount: 0 },
];
const garden = { id: "garden", label: "Garden", path: "Garden" };

let container: HTMLElement;
let root: Root;
let moves: string[];
let confirm: (folder: FolderTreeNode) => void;

const show = () =>
	act(async () =>
		root.render(
			createElement(MoveDrawer, {
				folders,
				open: true,
				onMove: (id) => moves.push(id),
				onCreateFolder: () =>
					new Promise<FolderTreeNode>((resolve) => {
						confirm = resolve;
					}),
			}),
		),
	);

const typeName = async (name: string) => {
	const field = container.querySelector("input");
	assert.ok(field);
	await act(async () => {
		Object.getOwnPropertyDescriptor(
			HTMLInputElement.prototype,
			"value",
		)?.set?.call(field, name);
		field.dispatchEvent(new Event("input", { bubbles: true }));
	});
};

const row = (text: string) =>
	[...container.querySelectorAll("button")].find(
		({ ariaLabel, textContent }) => (ariaLabel ?? textContent) === text,
	);
const tap = (text: string) => act(async () => row(text)?.click());

beforeEach(async () => {
	container = document.createElement("div");
	document.body.append(container);
	root = createRoot(container);
	moves = [];
	await show();
});

afterEach(async () => {
	await act(async () => root.unmount());
	container.remove();
});

describe("MoveDrawer", () => {
	it("moves to a new folder once it is there, and to no other meanwhile", async () => {
		await typeName("Garden");
		await tap("New folder “Garden”");
		const list = container.querySelector('[aria-label="Folders"]');
		assert.equal(list?.hasAttribute("inert"), true);
		await act(async () => confirm(garden));
		assert.deepEqual(moves, ["garden"]);
	});

	it("doesn't move to a folder that only shows where a match sits", async () => {
		await typeName("hotels");
		await tap("Travel");
		assert.deepEqual(moves, []);
		await tap("Hotels");
		assert.deepEqual(moves, ["hotels"]);
	});

	it("tells two folders with one name apart", async () => {
		await tap("Trash, Deleted Messages, 1,204 emails");
		await tap("Trash, Trash, 0 emails");
		assert.deepEqual(moves, ["trash", "old-trash"]);
	});
});
