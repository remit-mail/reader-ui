/**
 * An update without a field leaves that field as the server has it. The composer
 * left emptied fields out, so somebody who was removed from Cc still got the mail.
 *
 * The stub keeps a draft the way the server does and records what a send takes.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type {
	RemitImapAccountResponse,
	RemitImapDescribeMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { act, createElement, useState } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;
Object.defineProperty(Range.prototype, "getBoundingClientRect", {
	configurable: true,
	value: () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }),
});

const DRAFT_ID = "draft-1";
const AUTOSAVE_MS = 2200;

const account = {
	accountId: "acc-1",
	email: "me@example.com",
	smtpEnabled: true,
} as unknown as RemitImapAccountResponse;

const sourceMessage = {
	message: { messageId: "msg-1" },
	envelope: {
		subject: "Lunch",
		messageIdValue: "<m1@example.com>",
		from: [{ normalizedEmail: "sender@example.com" }],
		replyTo: [],
		to: [{ normalizedEmail: account.email }],
		cc: [{ normalizedEmail: "removed@example.com" }],
	},
	references: [],
	bodyParts: [],
} as unknown as RemitImapDescribeMessageResponse;

const savedDraft = {
	outboxMessageId: DRAFT_ID,
	accountId: account.accountId,
	fromAddress: account.email,
	toAddresses: ["sender@example.com"],
	ccAddresses: ["removed@example.com"],
	bccAddresses: ["hidden@example.com"],
	subject: "Old subject",
	textBody: "Old text",
	htmlBody: "",
	references: [],
	attachments: [],
	status: "draft",
};

const EMPTIED = {
	ccAddresses: [],
	bccAddresses: [],
	subject: "",
	textBody: "",
	htmlBody: "",
};

let harness: DomHarness;
let http: HttpMock;
let stored: Record<string, unknown>;
let sent: Record<string, unknown> | undefined;
const closeRequestRef: { current: (() => Promise<boolean>) | null } = {
	current: null,
};

afterEach(() => {
	harness.close();
	http.restore();
});

const Composer = ({ draftId }: { draftId?: string }) => {
	const [id, setId] = useState(draftId);
	return createElement(ComposeForm, {
		mode: draftId ? "new" : "reply-all",
		account,
		sourceMessage: draftId ? undefined : sourceMessage,
		outboxMessageId: id,
		onDraftCreated: setId,
		onClose: () => undefined,
		closeRequestRef,
	});
};

const mount = async (
	draftId?: string,
	saved: Partial<typeof savedDraft> = {},
): Promise<void> => {
	stored = { ...savedDraft, ...saved };
	sent = undefined;
	http = mockFetch((call) => {
		if (call.path.endsWith("/config")) return { accounts: [account] };
		if (call.path.endsWith("/send")) sent = stored;
		else if (call.method === "POST") stored = { ...savedDraft, ...call.body };
		else if (call.method === "PATCH") stored = { ...stored, ...call.body };
		return stored;
	});
	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: createRouter({
				routeTree: createRootRoute(),
				history: createMemoryHistory({ initialEntries: ["/"] }),
			}) as unknown as AnyRouter,
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(
				ComposeProvider,
				null,
				createElement(Composer, { draftId }),
			),
		}),
	);
	await harness.waitFor(
		() => harness.query('[aria-label="Remove removed@example.com"]') !== null,
		"the Cc address is on screen",
	);
};

const remove = (address: string): void =>
	harness.click(harness.byLabel(`Remove ${address}`));

const emptyAllButTo = async (): Promise<void> => {
	remove("removed@example.com");
	remove("hidden@example.com");
	const subject = harness.query("[data-subject-field]");
	assert.ok(subject);
	harness.type(subject, "");
	await harness.waitFor(
		() => harness.query("textarea") !== null,
		"the text is on screen",
		10_000,
	);
	const text = harness.query("textarea");
	assert.ok(text);
	harness.type(text, "");
	await harness.flush();
};

const updates = () => http.calls.filter((call) => call.method === "PATCH");

const contentOf = (entry: Record<string, unknown> | undefined) => ({
	ccAddresses: entry?.ccAddresses,
	bccAddresses: entry?.bccAddresses,
	subject: entry?.subject,
	textBody: entry?.textBody,
	htmlBody: entry?.htmlBody,
});

const send = async (): Promise<void> => {
	harness.click(harness.byText("button", "Send"));
	await harness.waitFor(() => sent !== undefined, "the send went out");
};

describe("a saved draft with emptied fields", () => {
	for (const status of ["draft", "failed"]) {
		it(`is sent as it is on screen, opened as ${status}`, async () => {
			await mount(DRAFT_ID, { status });
			await emptyAllButTo();
			await send();

			assert.deepEqual(contentOf(updates().at(-1)?.body), EMPTIED);
			assert.deepEqual(contentOf(sent), EMPTIED);
			assert.deepEqual(sent?.toAddresses, ["sender@example.com"]);
		});
	}

	it("is sent without its formatted text after a switch to plain text", async () => {
		await mount(DRAFT_ID, { htmlBody: "<p>Old text</p>" });
		await harness.waitFor(
			() => harness.query("[contenteditable]") !== null,
			"the formatted text is on screen",
			10_000,
		);
		const toPlainText = harness.query('button[title="Plain text"]');
		assert.ok(toPlainText);
		harness.click(toPlainText);
		await send();

		assert.equal(sent?.htmlBody, "");
		assert.equal(sent?.textBody, "Old text");
	});

	it("is autosaved as it is on screen", async () => {
		await mount(DRAFT_ID);
		await emptyAllButTo();
		await harness.wait(AUTOSAVE_MS);

		assert.deepEqual(contentOf(updates().at(-1)?.body), EMPTIED);
	});

	it("is autosaved when nothing is left in it", async () => {
		await mount(DRAFT_ID);
		await emptyAllButTo();
		remove("sender@example.com");
		await harness.wait(AUTOSAVE_MS);

		assert.deepEqual(contentOf(stored), EMPTIED);
		assert.deepEqual(stored.toAddresses, []);
	});

	it("is saved on close when nothing is left in it", async () => {
		await mount(DRAFT_ID);
		await emptyAllButTo();
		remove("sender@example.com");

		await act(async () => {
			assert.equal(await closeRequestRef.current?.(), true);
		});
		assert.deepEqual(contentOf(stored), EMPTIED);
		assert.deepEqual(stored.toAddresses, []);
	});
});

it("sends a reply to all without the person removed after it was saved", async () => {
	await mount();
	await harness.waitFor(
		() => http.calls.some((call) => call.method === "POST"),
		"the reply is saved as a draft",
		AUTOSAVE_MS + 1000,
	);
	assert.deepEqual(stored.ccAddresses, ["removed@example.com"]);

	remove("removed@example.com");
	await send();

	assert.deepEqual(updates().at(-1)?.body?.ccAddresses, []);
	assert.deepEqual(sent?.ccAddresses, []);
});
