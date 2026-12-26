/**
 * Issue #344: a plain-text draft was opened and sent, and an empty mail went out.
 *
 * The composer opens on the empty formatted editor, and the draft fills the
 * fields when it is read. StrictMode, which the shell renders in, runs the
 * effects of a new editor twice in a development build. When the draft came in
 * the render that mounted the editor, the second run reported the empty document
 * after the text of the draft was in.
 *
 * The editor's script and the draft both arrive inside one `act` here, so they
 * always land in one render.
 */

import assert from "node:assert/strict";
import { afterEach, before, describe, it } from "node:test";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { createElement, StrictMode, useState } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	type HttpMock,
	httpError,
	mockDraftFetch,
} from "../../test-support/http";
import { ComposeProvider } from "./ComposeProvider";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;
// The rich editor measures its caret, which jsdom does not do.
Range.prototype.getBoundingClientRect = () =>
	document.body.getBoundingClientRect();

const AUTOSAVE_MS = 2200;
const DRAFT_ID = "draft-1";
const TEXT = "The train leaves at nine.";
const account = {
	accountId: "acc-1",
	email: "me@example.com",
	smtpEnabled: true,
} as unknown as RemitImapAccountResponse;

const plainDraft = {
	outboxMessageId: DRAFT_ID,
	accountId: account.accountId,
	fromAddress: account.email,
	toAddresses: ["friend@example.com"],
	ccAddresses: [],
	bccAddresses: [],
	references: [],
	attachments: [],
	subject: "Saturday",
	textBody: TEXT,
	status: "draft",
};

let harness: DomHarness;
let http: HttpMock;
let isGone: boolean;
let pages = 0;

before(() => import("@remit/ui/rich-text"));

afterEach(() => {
	harness.close();
	http.restore();
});

const open = async (draft: object = plainDraft): Promise<void> => {
	isGone = false;
	// A page loads the editor's script once, and every test is a new page.
	pages += 1;
	const { ComposeForm }: typeof import("./ComposeForm") = await import(
		`./ComposeForm?page=${pages}`
	);
	const Composer = () => {
		const [draftId, setDraftId] = useState<string | undefined>(DRAFT_ID);
		return createElement(ComposeForm, {
			mode: "new",
			account,
			outboxMessageId: draftId,
			onDraftCreated: setDraftId,
			onClose: () => undefined,
		});
	};
	http = mockDraftFetch(async (call) => {
		if (call.path.endsWith("/config")) return { accounts: [account] };
		if (isGone && call.path.endsWith(DRAFT_ID)) return httpError(404);
		if (call.path.endsWith("/send")) return { ...draft, status: "sending" };
		if (call.method === "GET" && call.path.endsWith("/outbox"))
			return { items: [] };
		return call.method === "POST"
			? { ...draft, ...call.body, outboxMessageId: "draft-2" }
			: { ...draft, ...call.body };
	});
	// The composer reads from the address whether a new message goes on here.
	window.history.replaceState(null, "", "/mail/inbox/compose");
	harness = createDomHarness();
	const rootRoute = createRootRoute();
	const router = createRouter({
		routeTree: rootRoute,
		history: createMemoryHistory({ initialEntries: ["/"] }),
	}) as unknown as AnyRouter;
	harness.renderApp(
		createElement(
			StrictMode,
			null,
			createElement(RouterContextProvider, {
				router,
				// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
				children: createElement(ComposeProvider, null, createElement(Composer)),
			}),
		),
	);
	await harness.wait(100);
	await harness.wait(100);
};

const plainField = (): HTMLTextAreaElement => {
	const field = harness.query<HTMLTextAreaElement>(
		"[data-testid=compose-body-plain]",
	);
	assert.ok(field, "the plain-text field is not on the screen");
	return field;
};

const changeSubject = () => {
	const field = harness.query("[data-subject-field]");
	assert.ok(field, "the subject field is not on the screen");
	harness.type(field, "Sunday");
};

const writes = () =>
	http.calls.filter(({ method }) => method === "PATCH" || method === "POST");
const saves = () => writes().filter(({ path }) => !path.endsWith("/send"));

describe("what is on the screen is what is saved", () => {
	it("keeps the text when only the subject changes", async () => {
		await open();
		assert.equal(plainField().value, TEXT);
		changeSubject();
		await harness.wait(AUTOSAVE_MS);
		assert.equal(saves().at(-1)?.body?.subject, "Sunday");
		assert.equal(saves().at(-1)?.body?.textBody, TEXT);
	});

	it("sends the text of a draft that was only opened", async () => {
		await open();
		harness.click(harness.byText("button", "Send"));
		await harness.waitFor(
			() => writes().some(({ path }) => path.endsWith("/send")),
			"the send",
		);
		assert.deepEqual(
			saves().map(({ body }) => body?.textBody),
			[TEXT],
		);
	});

	it("keeps the text of a draft that is gone as a new draft", async () => {
		await open();
		isGone = true;
		changeSubject();
		await harness.wait(AUTOSAVE_MS);
		harness.click(harness.byText("button", "Keep as a new draft"));
		await harness.wait(AUTOSAVE_MS);
		assert.equal(plainField().value, TEXT);
		assert.equal(saves().at(-1)?.method, "POST");
		assert.equal(saves().at(-1)?.body?.textBody, TEXT);
	});

	it("saves text that somebody cleared as empty", async () => {
		await open();
		harness.type(plainField(), "");
		await harness.wait(AUTOSAVE_MS);
		assert.equal(saves().at(-1)?.body?.textBody, "");
	});

	it("writes nothing for a formatted draft that was only opened", async () => {
		await open({
			...plainDraft,
			htmlBody: `<div lang="en"><p>${TEXT}</p></div>`,
		});
		await harness.wait(AUTOSAVE_MS);
		assert.deepEqual(writes(), []);
	});
});
