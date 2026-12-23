import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { MessageListPane } from "./message-list-pane.js";

const baseProps = { selectionBar: null, listBody: null };

describe("MessageListPane", () => {
	it("surfaces the specific error message and a report path in the error state", () => {
		const html = renderToString(
			createElement(MessageListPane, {
				...baseProps,
				isDesktop: true,
				listState: "error",
				errorMessage: "IMAP connection timed out",
				onRetry: () => undefined,
				onReportError: () => undefined,
			}),
		);
		assert.match(html, /IMAP connection timed out/);
		assert.match(html, /Retry/);
		assert.match(html, /Report a problem/);
	});

	it("forwards the filter to the empty state so a narrowed list says so (#306)", () => {
		const html = renderToString(
			createElement(MessageListPane, {
				...baseProps,
				isDesktop: true,
				listState: "empty",
				listFilter: {
					label: "Personal mail",
					reach: "whole-folder",
					onClear: () => undefined,
				},
				listScopeLabel: "Inbox",
			}),
		);
		assert.match(html, /No Personal mail in Inbox/);
		assert.match(html, /Every message in this folder was checked\./);
		assert.doesNotMatch(html, /No messages in this mailbox/);
	});

	it("keeps the plain empty copy when nothing narrows the list", () => {
		const html = renderToString(
			createElement(MessageListPane, {
				...baseProps,
				isDesktop: true,
				listState: "empty",
			}),
		);
		assert.match(html, /No messages in this mailbox/);
		assert.doesNotMatch(html, /Every message in this folder was checked\./);
	});
});
