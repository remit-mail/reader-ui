import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import type { ThreadSection } from "./app-shell-types.js";
import { MessageListPane } from "./message-list-pane.js";

const sections: ThreadSection[] = [
	{
		id: "today",
		label: "Today",
		threads: [
			{
				id: "t1",
				accountId: "a1",
				fromName: "Alex Rivera",
				fromEmail: "alex@example.com",
				subject: "Q3 planning notes",
				snippet: "Here are the notes from today's planning session.",
				timeLabel: "9:42",
			},
			{
				id: "t2",
				accountId: "a1",
				fromName: "Acme Billing",
				fromEmail: "billing@acme.com",
				subject: "Your invoice is ready",
				snippet: "Invoice #1042 is available to view.",
				timeLabel: "8:15",
			},
		],
	},
];

const baseProps = {
	listTitle: "Inbox",
	sections,
	flatList: true,
	onSelectThread: () => undefined,
};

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

	it("ticks the rows the consumer says are selected, and nothing else", () => {
		const html = renderToString(
			createElement(MessageListPane, {
				...baseProps,
				isDesktop: true,
				selection: {
					selectedIds: new Set(["t1"]),
					onToggle: () => undefined,
				},
			}),
		);
		assert.match(html, /aria-label="Deselect message"/);
		assert.match(html, /aria-label="Select message"/);
	});
});
