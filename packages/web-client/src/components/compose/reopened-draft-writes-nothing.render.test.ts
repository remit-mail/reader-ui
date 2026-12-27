/**
 * Issue #933: opening a message is not editing it.
 *
 * Editing a settled failure returns the row to `draft`, which is what gets a
 * message refused for a bad address back on its way. The composer's autosave
 * had no dirty check, though, and its effect runs on the render that fills the
 * fields from the server's copy — so opening a Failed message and pressing
 * Escape wrote a PATCH, and the row left the Outbox with the reader having
 * changed nothing. A status change nobody asked for, on a message they were
 * only reading.
 *
 * The rule pinned here: an untouched document writes nothing, and the first
 * real edit writes as it always did.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import type { ComposeInsertion } from "@remit/ui/rich-text";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { act, createElement, useState } from "react";
import { canUpdate } from "../../lib/pwa-update";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";

const ACCOUNT_ID = "acc-1";
const OUTBOX_MESSAGE_ID = "ob-933";
const AUTOSAVE_DEBOUNCE_MS = 2000;

const account = {
	accountId: ACCOUNT_ID,
	email: "me@example.com",
	smtpEnabled: true,
	composeLanguages: ["en", "nl"],
} as unknown as RemitImapAccountResponse;

/** The row as the Outbox holds it: refused, and still carrying what was typed. */
const failedEntry = {
	outboxMessageId: OUTBOX_MESSAGE_ID,
	accountId: ACCOUNT_ID,
	fromAddress: account.email,
	toAddresses: ["typo@exmaple.com"],
	attachments: [],
	ccAddresses: [],
	bccAddresses: [],
	references: [],
	subject: "Invoice",
	textBody: "Attached.",
	status: "failed",
	lastError: "550 5.1.0 mailbox unavailable",
};

/** As an assistant writes one: its HTML doesn't say which language it is in. */
const withoutLanguage = {
	...failedEntry,
	textBody: "Zullen we morgen om tien uur afspreken?",
	htmlBody: "<p>Zullen we morgen om tien uur afspreken?</p>",
};

const closeRequestRef: { current: (() => Promise<boolean>) | null } = {
	current: null,
};
let harness: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
});

(globalThis as { self?: typeof globalThis }).self ??= globalThis;
// The rich editor measures its caret, which jsdom does not do.
Range.prototype.getBoundingClientRect = () =>
	document.body.getBoundingClientRect();

const rootRoute = createRootRoute();
const mailboxRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/mail/$mailboxId",
	validateSearch: (search: Record<string, unknown>) => search,
});

const testRouter = (): AnyRouter =>
	createRouter({
		routeTree: rootRoute.addChildren([mailboxRoute]),
		history: createMemoryHistory({ initialEntries: ["/mail/mbx-1"] }),
	}) as unknown as AnyRouter;

let insert: (insertion: ComposeInsertion) => void;

const Opened = () => {
	const [draftId, setDraftId] = useState<string | undefined>(OUTBOX_MESSAGE_ID);
	const [insertion, setInsertion] = useState<ComposeInsertion>();
	insert = setInsertion;

	return createElement(ComposeForm, {
		mode: "new",
		account,
		outboxMessageId: draftId,
		insertion,
		onDraftCreated: setDraftId,
		onClose: () => undefined,
		closeRequestRef,
	});
};

const writes = () =>
	(http?.calls ?? []).filter(
		(call) => call.method === "PATCH" || call.method === "POST",
	);

const mount = async (entry: object = failedEntry): Promise<void> => {
	http = mockFetch(async (call) => {
		if (call.path.endsWith("/config")) return { accounts: [account] };
		return entry;
	});

	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: testRouter(),
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(ComposeProvider, null, createElement(Opened)),
		}),
	);
	await harness.flush();
	await harness.wait(50);
};

const subjectField = (): HTMLElement => {
	const field = harness?.query("[data-subject-field]");
	if (!field) throw new Error("the compose subject field is not mounted");
	return field;
};

const languageChip = (): HTMLElement => {
	const chip = harness?.query('[data-testid="compose-language-chip"]');
	if (!chip) throw new Error("the language chip is not mounted");
	return chip;
};
/** One long wait would hold the guess back until that wait is over. */
const languageIsDetected = () =>
	harness?.waitFor(
		() => languageChip().dataset.languageSource === "detected",
		"the language to be detected",
	);

describe("a message reopened in the composer", () => {
	it("writes nothing while nobody has touched it", async () => {
		await mount();

		await harness?.wait(AUTOSAVE_DEBOUNCE_MS + 200);
		assert.ok(closeRequestRef.current);
		assert.equal(await closeRequestRef.current(), true);

		assert.deepEqual(
			writes().map((call) => call.method),
			[],
			"reopening a message must not change it",
		);
	});

	it("writes nothing for a formatted draft in another language, until an edit", async () => {
		await mount({
			...failedEntry,
			textBody: "Tot morgen.\n\n> Lukt het?",
			htmlBody:
				'<div lang="nl"><p>Tot morgen.</p><blockquote type="cite"><p>Lukt <b>het</b>?</p></blockquote></div>',
		});
		await harness?.wait(AUTOSAVE_DEBOUNCE_MS + 200);
		assert.deepEqual(writes(), []);

		harness?.type(subjectField(), "Invoice, corrected");
		await harness?.wait(AUTOSAVE_DEBOUNCE_MS + 200);
		assert.equal(writes().at(-1)?.body?.subject, "Invoice, corrected");
		assert.match(String(writes().at(-1)?.body?.htmlBody), /lang="nl"/);
	});

	it("writes nothing when the language of a draft without one is detected", async () => {
		await mount(withoutLanguage);
		await languageIsDetected();
		assert.equal(languageChip().dataset.language, "nl");
		await harness?.wait(AUTOSAVE_DEBOUNCE_MS + 200);
		assert.ok(closeRequestRef.current);
		assert.equal(await closeRequestRef.current(), true);
		assert.deepEqual(writes(), []);

		harness?.type(subjectField(), "Invoice, corrected");
		await harness?.wait(AUTOSAVE_DEBOUNCE_MS + 200);
		assert.equal(writes().at(-1)?.body?.subject, "Invoice, corrected");
		assert.match(String(writes().at(-1)?.body?.htmlBody), /lang="nl"/);
	});

	it("writes a language that somebody picks, also the one that was detected", async () => {
		await mount(withoutLanguage);
		await languageIsDetected();
		harness?.click(languageChip());
		const item = harness?.byText('[role="menuitemradio"]', "Nederlands");
		assert.ok(item);
		harness?.click(item);
		assert.equal(languageChip().dataset.languageSource, "manual");
		await harness?.wait(AUTOSAVE_DEBOUNCE_MS + 200);
		assert.match(String(writes().at(-1)?.body?.htmlBody), /lang="nl"/);
	});

	it("writes text that was inserted before the language was detected", async () => {
		await mount(withoutLanguage);
		act(() => insert({ version: 1, text: "Dat komt mij goed uit. " }));
		await languageIsDetected();
		await harness?.wait(AUTOSAVE_DEBOUNCE_MS + 200);
		assert.match(String(writes().at(-1)?.body?.textBody), /komt mij goed uit/);
		assert.match(String(writes().at(-1)?.body?.htmlBody), /lang="nl"/);
	});

	it("writes text that was inserted while a formatted draft was opening", async () => {
		let arrive!: (entry: object) => void;
		await mount(
			new Promise<object>((resolve) => {
				arrive = resolve;
			}),
		);
		act(() => insert({ version: 1, text: "Tuesday at ten. " }));
		arrive({
			...failedEntry,
			htmlBody: '<div lang="en"><p>Attached.</p></div>',
		});
		await harness?.wait(AUTOSAVE_DEBOUNCE_MS + 400);
		assert.match(String(writes().at(-1)?.body?.textBody), /Tuesday at ten/);
	});

	it("writes the first real edit", async () => {
		await mount();

		harness?.type(subjectField(), "Invoice, corrected");
		assert.equal(
			canUpdate(),
			false,
			"unsaved composition must veto worker activation",
		);
		await harness?.wait(AUTOSAVE_DEBOUNCE_MS + 200);

		const written = writes().at(-1);
		assert.equal(written?.method, "PATCH");
		assert.equal(written?.body?.subject, "Invoice, corrected");
		assert.equal(
			canUpdate(),
			false,
			"autosave must not interrupt an open composer",
		);
		harness?.close();
		harness = undefined;
		assert.equal(
			canUpdate(),
			true,
			"closing composition releases the update blocker",
		);
	});
});

it("holds activation after the real composer closes until its debounced save settles", async () => {
	await mount();
	let finishSave!: () => void;
	const saving = new Promise<void>((resolve) => {
		finishSave = resolve;
	});
	http?.restore();
	http = mockFetch(async (call) => {
		if (call.method === "PATCH") {
			await saving;
			return { ...failedEntry, ...call.body };
		}
		return failedEntry;
	});
	harness?.type(subjectField(), "The edit just before closing");
	await harness?.flush();
	harness?.close();
	harness = undefined;
	assert.equal(canUpdate(), false, "the debounce outlives the form");
	await new Promise((resolve) =>
		setTimeout(resolve, AUTOSAVE_DEBOUNCE_MS + 100),
	);
	assert.equal(writes().at(-1)?.body?.subject, "The edit just before closing");
	assert.equal(
		canUpdate(),
		false,
		"the in-flight save still vetoes activation",
	);
	finishSave();
	await new Promise((resolve) => setTimeout(resolve, 30));
	assert.equal(canUpdate(), true);
});

it("flushes the latest edit before a mobile close completes", async () => {
	await mount();
	harness?.type(subjectField(), "Saved on close");
	assert.ok(closeRequestRef.current);
	const saved = await closeRequestRef.current();
	assert.equal(saved, true);
	assert.equal(writes().at(-1)?.body?.subject, "Saved on close");
});
