import "@remit/test-dom";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderPortalled } from "../test-support/render-portalled.js";
import {
	FolderRenamePanel,
	type FolderRenamePanelProps,
} from "./folder-rename-panel.js";

const render = (props: Partial<FolderRenamePanelProps>) =>
	renderPortalled(
		createElement(FolderRenamePanel, {
			open: true,
			folderLabel: "Trash",
			defaultLabel: "Deleted Messages",
			name: "Trash",
			onNameChange: () => undefined,
			onSubmit: () => undefined,
			onClose: () => undefined,
			...props,
		}),
	);

describe("FolderRenamePanel", () => {
	it("holds the wait while the name is saved", () => {
		const html = render({ pending: true });
		assert.match(html, /Saving…/);
		assert.match(html, /disabled/);
	});

	it("states a failure where it happened", () => {
		assert.match(
			render({ error: "Couldn't save that name." }),
			/role="alert"[^>]*>Couldn't save that name./,
		);
	});
});
