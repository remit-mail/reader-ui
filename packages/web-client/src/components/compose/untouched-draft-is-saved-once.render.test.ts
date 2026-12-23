/**
 * A reply that nobody was typing in saved itself every two seconds: each save
 * rendered the composer, the render built the quote anew, and a new quote read
 * as an edit.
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
import { createElement, useState } from "react";
import {
	type DraftData,
	hasUnsavedEdits,
	takeUnsavedEdits,
	useSaveDraft,
} from "../../hooks/useSaveDraft";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;

const AUTOSAVE_MS = 2200;
const BODY_URL = "/content/msg-1/body";

const account = {
	accountId: "acc-1",
	email: "me@example.com",
	smtpEnabled: true,
} as unknown as RemitImapAccountResponse;

const sourceMessage = {
	message: { messageId: "msg-1" },
	envelope: {
		subject: "Lunch",
		date: Date.UTC(2026, 5, 24, 9, 14),
		messageIdValue: "<m1@example.com>",
		from: [{ normalizedEmail: "sender@example.com" }],
		replyTo: [],
		to: [{ normalizedEmail: account.email }],
		cc: [{ normalizedEmail: "other@example.com" }],
	},
	references: [],
	bodyParts: [
		{
			mediaType: "TEXT",
			mediaSubtype: "HTML",
			contentUrl: BODY_URL,
			isMultipart: false,
		},
	],
} as unknown as RemitImapDescribeMessageResponse;

let harness: DomHarness;
let http: HttpMock;
let gate: Promise<void> | undefined;

afterEach(() => {
	harness.close();
	http.restore();
	gate = undefined;
});

const ReplyAll = () => {
	const [draftId, setDraftId] = useState<string>();
	return createElement(ComposeForm, {
		mode: "reply-all",
		account,
		sourceMessage,
		outboxMessageId: draftId,
		onDraftCreated: setDraftId,
		onClose: () => undefined,
	});
};

const mount = async (): Promise<void> => {
	http = mockFetch(async (call) => {
		if (call.path === BODY_URL)
			return new Response("<p>Are we <b>still</b> on?</p>", {
				headers: { "content-type": "text/html" },
			});
		if (call.path.endsWith("/config")) return { accounts: [account] };
		if (call.method === "PATCH") await gate;
		return { outboxMessageId: "draft-1", ...call.body };
	});
	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: createRouter({
				routeTree: createRootRoute(),
				history: createMemoryHistory({ initialEntries: ["/"] }),
			}) as unknown as AnyRouter,
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(ComposeProvider, null, createElement(ReplyAll)),
		}),
	);
	await harness.waitFor(
		() => writes().length > 0,
		"the reply is saved as a draft",
		AUTOSAVE_MS + 3000,
	);
};

const writes = () =>
	http.calls.filter(
		(call) => call.method === "POST" || call.method === "PATCH",
	);

const typeSubject = (subject: string): void => {
	const field = harness.query("[data-subject-field]");
	assert.ok(field);
	harness.type(field, subject);
};

describe("a reply that quotes the message it answers", () => {
	it("is saved once while nobody types", async () => {
		await mount();
		await harness.wait(2 * AUTOSAVE_MS);

		assert.deepEqual(
			writes().map((call) => call.method),
			["POST"],
		);
		assert.match(String(writes()[0]?.body?.textBody), /> Are we/);
	});

	it("saves what is typed while a save is under way, and then stays quiet", async () => {
		await mount();
		let answer = (): void => undefined;
		gate = new Promise((resolve) => {
			answer = resolve;
		});
		typeSubject("First");
		await harness.wait(AUTOSAVE_MS);
		typeSubject("Second");
		await harness.wait(AUTOSAVE_MS);
		answer();
		await harness.wait(2 * AUTOSAVE_MS);

		assert.deepEqual(
			writes().map((call) => call.body?.subject),
			["Re: Lunch", "First", "Second"],
		);
	});
});

const draft = (subject: string): DraftData => ({
	accountId: account.accountId,
	toAddresses: ["sender@example.com"],
	ccAddresses: [],
	bccAddresses: [],
	subject,
});

let save: (data: DraftData) => void;
let stopAutoSave: (outboxMessageId: string) => void;
const Saver = () => {
	const [outboxMessageId, onDraftCreated] = useState<string>();
	const hook = useSaveDraft({
		partitionKey: "tenant-1",
		outboxMessageId,
		savedAccountIdRef: { current: account.accountId },
		onDraftCreated,
		onDraftSaved: () => undefined,
	});
	save = hook.saveDraft;
	stopAutoSave = hook.stopAutoSave;
	return null;
};

it("saves the same content again after a save that failed", async () => {
	http = mockFetch(() => httpError(409));
	harness = createDomHarness();
	harness.renderApp(createElement(Saver));

	save(draft("Lunch"));
	await harness.wait(AUTOSAVE_MS);
	save(draft("Lunch"));
	await harness.wait(AUTOSAVE_MS);

	assert.equal(writes().length, 2);
});

it("keeps what is typed while the draft is created under that draft until it is saved", async () => {
	let answer = (): void => undefined;
	const created = new Promise<void>((resolve) => {
		answer = resolve;
	});
	http = mockFetch(async (call) => {
		if (call.method === "POST") await created;
		return { outboxMessageId: "draft-1", ...call.body };
	});
	harness = createDomHarness();
	harness.renderApp(createElement(Saver));

	save(draft("First"));
	await harness.wait(AUTOSAVE_MS);
	save(draft("Second"));
	answer();
	await harness.wait(50);
	// The composer asks again when the id arrives.
	save(draft("Second"));
	assert.equal(hasUnsavedEdits("draft-1"), true);
	await harness.wait(AUTOSAVE_MS);

	assert.equal(hasUnsavedEdits("draft-1"), false);
	assert.deepEqual(
		writes().map((call) => call.body?.subject),
		["First", "Second"],
	);
});

it("leaves the text of the next message alone when the one before is created", async () => {
	http = mockFetch((call) => ({ outboxMessageId: "draft-1", ...call.body }));
	harness = createDomHarness();
	const address = window.location.href;
	const writeAt = (path: string, subject: string) => {
		window.history.replaceState(null, "", path);
		harness.renderApp(createElement(Saver, { key: path }));
		save(draft(subject));
	};
	writeAt("/first", "First");
	await harness.wait(AUTOSAVE_MS / 2);
	writeAt("/second", "Second");
	await harness.waitFor(() => writes().length === 1, "the first is created");
	await harness.wait(50);

	const kept = takeUnsavedEdits("tenant-1", undefined);
	window.history.replaceState(null, "", address);
	assert.equal(writes()[0]?.body?.subject, "First");
	assert.equal(kept?.subject, "Second");
	assert.equal(hasUnsavedEdits("draft-1"), false);
	await harness.wait(AUTOSAVE_MS);
});

it("keeps no copy of a message that was sent", async () => {
	http = mockFetch((call) => ({ outboxMessageId: "draft-1", ...call.body }));
	harness = createDomHarness();
	harness.renderApp(createElement(Saver));

	save(draft("Lunch"));
	await harness.wait(AUTOSAVE_MS);
	stopAutoSave("draft-1");
	// The composer asks again when the send settles.
	save(draft("Lunch"));

	assert.equal(hasUnsavedEdits("draft-1"), false);
});
