import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { BroadcastChannel } from "node:worker_threads";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { indexedDB } from "fake-indexeddb";
import { createElement, useState } from "react";
import { hasUnsavedEdits } from "../../hooks/useSaveDraft";
import { newOpenDraft } from "../../lib/open-draft";
import { installSession } from "../../lib/session";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";
import "../../lib/client";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;
// The rich editor measures its caret, which jsdom does not do.
Range.prototype.getBoundingClientRect = () =>
	document.body.getBoundingClientRect();
Object.defineProperty(globalThis, "sessionStorage", {
	configurable: true,
	value: window.sessionStorage,
});
Object.assign(globalThis, { indexedDB });
const originalChannel = globalThis.BroadcastChannel;
globalThis.BroadcastChannel = class extends BroadcastChannel {
	constructor(name: string) {
		super(name);
		this.unref();
	}
} as unknown as typeof globalThis.BroadcastChannel;
installSession({
	getToken: async () => null,
	signOut: () => {},
	signInUrl: "/",
	stop: () => {},
	sessionUrl: "/api/session",
});
globalThis.BroadcastChannel = originalChannel;

const account = {
	accountId: "acc-1",
	email: "me@example.com",
	smtpEnabled: true,
	composeLanguages: ["en", "nl"],
} as unknown as RemitImapAccountResponse;
const saved = {
	outboxMessageId: "draft-a",
	accountId: "acc-1",
	fromAddress: account.email,
	toAddresses: ["friend@example.com"],
	ccAddresses: [],
	bccAddresses: [],
	references: [],
	attachments: [],
	subject: "Saved",
	textBody: "Saved body.",
	status: "draft",
};
const gone = () =>
	new Response(
		JSON.stringify({
			statusCode: 404,
			message: "OutboxMessage not found: draft-a",
		}),
		{ status: 404, headers: { "content-type": "application/json" } },
	);

let harness: DomHarness;
let runs = 0;
// Its own text per test: a save left over from the one before clears kept text
// that is the same as its own.
let typed = "";
let http: HttpMock;
let closed = 0;
let moved = false;
let goneAtSend = false;
let openDraft: (id: string) => void;
let goBack: () => void;
let stored: { textBody?: string; htmlBody?: string } = {};

afterEach(() => {
	harness.close();
	http.restore();
	window.sessionStorage.clear();
	stored = {};
});

function Composer() {
	const [open, setOpen] = useState(true);
	const [id, setId] = useState("draft-a");
	openDraft = setId;
	goBack = () => setOpen(true);
	return open
		? createElement(ComposeForm, {
				mode: "new",
				account,
				outboxMessageId: id,
				onDraftCreated: () => undefined,
				onClose: () => {
					closed += 1;
					setOpen(false);
				},
			})
		: null;
}
const mount = () => {
	window.history.replaceState(null, "", "/mail/inbox/compose/draft-a");
	http = mockFetch((call) => {
		if (call.path === "/api/session")
			return new Response(JSON.stringify({ partitionKey: "P" }), {
				headers: { "content-type": "application/json" },
			});
		if (call.path.endsWith("/config")) return { accounts: [account] };
		if (call.path.includes("/draft-b"))
			return { ...saved, outboxMessageId: "draft-b", subject: "Copy" };
		if (!call.path.includes("/draft-")) return {};
		if (goneAtSend && call.path.endsWith("/send")) return gone();
		return moved ? gone() : { ...saved, ...stored };
	});
	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: createRouter({
				routeTree: createRootRoute(),
				history: createMemoryHistory({ initialEntries: ["/"] }),
			}) as unknown as AnyRouter,
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(ComposeProvider, null, createElement(Composer)),
		}),
	);
};
const subject = () =>
	harness.query<HTMLInputElement>("input[data-subject-field]")?.value;
const open = async () => {
	runs += 1;
	typed = `Typed after the move ${runs}`;
	closed = 0;
	moved = false;
	goneAtSend = false;
	mount();
	await harness.waitFor(() => subject() === "Saved", "open");
	await harness.wait(100);
};
const type = (text: string) => {
	const field = harness.query<HTMLInputElement>("input[data-subject-field]");
	assert.ok(field);
	harness.type(field, text);
};
const notice = () =>
	harness.query('[data-testid="compose-draft-gone"]')?.textContent ?? "";
const requests = (method: string) =>
	http.calls.filter((call) => call.method === method).length;

const reopen = async () => {
	harness.close();
	http.restore();
	mount();
	await harness.wait(500);
};

/** Typing first, so the draft is known to hold unsaved text when it goes. */
const typeOnGoneDraft = async () => {
	await open();
	moved = true;
	type(typed);
};

const assertKept = () => {
	assert.equal(closed, 0);
	assert.equal(subject(), typed);
	assert.match(
		notice(),
		/^This draft was moved, sent or deleted somewhere else\./,
	);
	assert.doesNotMatch(harness.text(), /OutboxMessage not found/);
};

const pressSend = async () => {
	harness.click(harness.byText("button", "Send"));
	await harness.wait(300);
};

describe("typed text on a draft the server no longer has", () => {
	it("stays when the autosave finds out, and after a reload", async () => {
		await typeOnGoneDraft();
		await harness.waitFor(() => notice() !== "", "the notice", 4000);
		assertKept();

		await reopen();
		assertKept();
		await pressSend();
		assertKept();
		assert.equal(requests("POST"), 0);
	});

	it("stays when Send finds out, and nothing is sent", async () => {
		await typeOnGoneDraft();
		await pressSend();
		assertKept();
		assert.equal(requests("POST"), 0);
	});

	it("stays when the draft goes between the save and the send", async () => {
		await open();
		goneAtSend = true;
		type(typed);
		await pressSend();
		assertKept();
		assert.equal(requests("POST"), 1);

		moved = true;
		await reopen();
		assertKept();
	});

	it("leaves the next draft that is opened alone", async () => {
		await typeOnGoneDraft();
		await harness.waitFor(() => notice() !== "", "the notice", 4000);

		openDraft("draft-b");
		await harness.waitFor(() => subject() === "Copy", "the next draft");
		assert.equal(notice(), "");
		assert.doesNotMatch(harness.text(), /Couldn't save draft/);
		await pressSend();
		assert.ok(http.calls.some((call) => call.path.endsWith("/draft-b/send")));
	});

	it("goes with a discard, which has nothing left to delete", async () => {
		await typeOnGoneDraft();
		await pressSend();
		harness.click(harness.byLabel("Discard"));
		await harness.wait(100);
		assert.match(harness.text(), /Your message has unsaved content/);
		assert.equal(closed, 0);
		harness.click(harness.byText("button", "Discard"));
		await harness.wait(100);
		assert.equal(closed, 1);
		assert.equal(requests("DELETE"), 0);

		await reopen();
		assert.equal(closed, 2);
	});
});

it("closes on a sent draft that is opened again, as before", async () => {
	await open();
	type(typed);
	await pressSend();
	assert.equal(requests("POST"), 1);
	assert.equal(closed, 1);
	moved = true;

	await reopen();
	assert.equal(closed, 2);
	assert.equal(notice(), "");
});

it("closes on a gone draft that is opened after another one was typed in", async () => {
	await open();
	type(typed);
	await harness.waitFor(() => requests("PATCH") > 0, "the save", 4000);
	moved = true;

	openDraft("draft-c");
	await harness.waitFor(() => closed === 1, "the composer to close");
	assert.equal(notice(), "");
});

const sentDrafts = {
	"a plain draft": {},
	"a draft in another language": {
		textBody: "Tot morgen.",
		htmlBody: '<div lang="nl"><p>Tot morgen.</p></div>',
	},
	"a draft without a language": {
		textBody: "Zullen we morgen om tien uur afspreken?",
		htmlBody: "<p>Zullen we morgen om tien uur afspreken?</p>",
	},
	"a draft with a quote": {
		textBody: "Fine by me.\n\n> Are we still on?",
		htmlBody:
			'<div lang="en"><p>Fine by me.</p><blockquote type="cite"><p>Are we <b>still</b> on?</p></blockquote></div>',
	},
};
for (const [name, body] of Object.entries(sentDrafts)) {
	it(`closes on Back after a send, when ${name} is still in the cache`, async () => {
		stored = body;
		await open();
		type(typed);
		await pressSend();
		assert.equal(closed, 1);

		goBack();
		await harness.waitFor(() => subject() !== undefined, "the form to open");
		// The composer guesses a language 400 ms after it opens.
		for (let step = 0; step < 6; step += 1) await harness.wait(100);
		moved = true;
		await harness.waitFor(() => closed === 2, "the composer to close", 4000);
		assert.equal(subject(), undefined);
		assert.equal(
			hasUnsavedEdits(newOpenDraft("draft-a"), { name: "compose" }),
			false,
		);
	});
}
