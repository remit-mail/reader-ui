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
import { createElement, useMemo, useState } from "react";
import {
	type DraftData,
	hasUnsavedEdits,
	takeUnsavedEdits,
	useSaveDraft,
} from "../../hooks/useSaveDraft";
import { newOpenDraft } from "../../lib/open-draft";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	type HttpMock,
	httpError,
	mockDraftFetch,
	mockFetch,
} from "../../test-support/http";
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
	http = mockDraftFetch(async (call) => {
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

const isKept = (outboxMessageId: string) =>
	hasUnsavedEdits(newOpenDraft(outboxMessageId), { name: "compose" });

let save: (data: DraftData) => void;
let close: () => void;
const Saver = ({ writes = "compose" }: { writes?: string }) => {
	const [outboxMessageId, onDraftCreated] = useState<string>();
	const hook = useSaveDraft({
		partitionKey: "tenant-1",
		outboxMessageId,
		place: useMemo(() => ({ name: writes }), [writes]),
		onDraftCreated,
		onDraftSaved: () => undefined,
		onIdFound: () => undefined,
		onSaveFailed: () => undefined,
	});
	save = (data) => hook.saveDraft(hook.openDraft, data);
	close = () => hook.closeDraft(hook.openDraft);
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
	http = mockDraftFetch(async (call) => {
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
	assert.equal(isKept("draft-1"), true);
	await harness.wait(AUTOSAVE_MS);

	assert.equal(isKept("draft-1"), false);
	assert.deepEqual(
		writes().map((call) => call.body?.subject),
		["First", "Second"],
	);
});

it("leaves the text of the next message alone when the one before is created", async () => {
	http = mockDraftFetch((call) =>
		call.body?.subject === "Second"
			? httpError(500)
			: { outboxMessageId: "draft-1", ...call.body },
	);
	harness = createDomHarness();
	const write = (writes: string, subject: string) => {
		harness.renderApp(createElement(Saver, { key: writes, writes }));
		save(draft(subject));
	};
	write("mail-1/reply", "First");
	await harness.wait(AUTOSAVE_MS / 2);
	write("mail-2/reply", "Second");
	await harness.wait(AUTOSAVE_MS);

	assert.deepEqual(
		writes().map((call) => call.body?.subject),
		["First", "Second"],
	);
	assert.equal(isKept("draft-1"), false);
	const kept = takeUnsavedEdits("tenant-1", newOpenDraft(undefined), {
		name: "mail-2/reply",
	});
	assert.equal(kept?.subject, "Second");
});

it("keeps no copy of a message that was sent", async () => {
	http = mockDraftFetch((call) => ({
		outboxMessageId: "draft-1",
		...call.body,
	}));
	harness = createDomHarness();
	harness.renderApp(createElement(Saver));

	save(draft("Lunch"));
	await harness.wait(AUTOSAVE_MS);
	close();
	// The composer asks again when the send settles.
	save(draft("Lunch"));

	assert.equal(isKept("draft-1"), false);
});
