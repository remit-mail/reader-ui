import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { RowActions } from "./row-actions.js";

describe("RowActions", () => {
	it("renders an icon-only destructive action with an accessible label", () => {
		const html = renderToString(
			createElement(RowActions, {
				actions: [
					{
						label: "Retry sending",
						iconOnly: true,
						onClick: () => undefined,
					},
				],
				destructive: {
					label: "Delete message",
					iconOnly: true,
					onClick: () => undefined,
				},
			}),
		);
		assert.match(html, /aria-label="Retry sending"/);
		assert.match(html, /aria-label="Delete message"/);
		assert.doesNotMatch(html, /disabled=""/);
	});
});
