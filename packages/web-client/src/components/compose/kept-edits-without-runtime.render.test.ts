import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import { BroadcastChannel } from "node:worker_threads";
import { outboxDetailOperationsGetOutboxMessageOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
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
import { indexedDB } from "fake-indexeddb";
import { createElement, type ReactNode, useState } from "react";
import { textIdOf } from "../../lib/draft-text";
import { installSession } from "../../lib/session";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";
import "../../lib/client";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;
Object.defineProperty(globalThis, "sessionStorage", {
	configurable: true,
	value: window.sessionStorage,
});

const account = {
	accountId: "acc-1",
	email: "me@example.com",
	smtpEnabled: true,
} as unknown as RemitImapAccountResponse;

const draft = (outboxMessageId: string, subject: string) => ({
	outboxMessageId,
	accountId: "acc-1",
	fromAddress: account.email,
	toAddresses: ["friend@example.com"],
	attachments: [],
	ccAddresses: [],
	bccAddresses: [],
	references: [],
	subject,
	textBody: "Saved body.",
	status: "draft",
});

const keep = (id: string, subject: string, edits: object = {}) =>
	window.sessionStorage.setItem(
		`remit:unsaved-draft:${id}`,
		JSON.stringify({
			partitionKey: "P",
			known: [textIdOf(draft(id, subject))],
			edits: { toAddresses: ["friend@example.com"], subject, ...edits },
		}),
	);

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

let harness: DomHarness | undefined;
let http: HttpMock | undefined;
let switchTo: (id: string) => void = () => undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
	window.sessionStorage.clear();
});

function Composer() {
	const [id, setId] = useState<string | undefined>("draft-a");
	switchTo = setId;
	return createElement(ComposeForm, {
		mode: "new",
		account,
		outboxMessageId: id,
		onDraftCreated: setId,
		onClose: () => undefined,
		closeRequestRef: { current: null },
	});
}

const mount = (
	answer: (path: string) => unknown,
	composer: ReactNode = createElement(Composer),
	session: Promise<void> = Promise.resolve(),
) => {
	http = mockFetch((call) =>
		call.path === "/api/session"
			? session.then(
					() =>
						new Response(JSON.stringify({ partitionKey: "P" }), {
							headers: { "content-type": "application/json" },
						}),
				)
			: call.path.endsWith("/config")
				? { accounts: [account] }
				: answer(call.path),
	);
	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: createRouter({
				routeTree: createRootRoute(),
				history: createMemoryHistory({ initialEntries: ["/"] }),
			}) as unknown as AnyRouter,
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(ComposeProvider, null, composer),
		}),
	);
};

const subject = (): string =>
	harness?.query<HTMLInputElement>("input[data-subject-field]")?.value ?? "";

it("gives another draft its own text when the first one's edits were taken", async () => {
	keep("draft-a", "Kept for a");
	mount((path) =>
		path.endsWith("/draft-a")
			? new Promise<never>(() => {})
			: draft("draft-b", "Saved b"),
	);
	await harness?.wait(50);
	harness?.queryClient.setQueryData(
		outboxDetailOperationsGetOutboxMessageOptions({
			path: { outboxMessageId: "draft-b" },
		}).queryKey,
		draft("draft-b", "Saved b") as never,
	);
	switchTo("draft-b");
	await harness?.waitFor(() => subject() !== "", "draft b opened");
	assert.equal(subject(), "Saved b");
	await harness?.wait(2200);
	assert.deepEqual(
		(http?.calls ?? [])
			.filter((call) => call.method === "PATCH" || call.method === "POST")
			.map((call) => call.body?.subject),
		[],
	);
	assert.ok(window.sessionStorage.getItem("remit:unsaved-draft:draft-a"));
});

it("does not fill a reply from the original while its kept edits are on their way", async () => {
	keep("msg-1/reply#1", "Kept for the reply");
	let answerSession = (): void => undefined;
	mount(
		() => ({}),
		createElement(ComposeForm, {
			mode: "reply",
			account,
			sourceMessage: {
				message: { messageId: "msg-1" },
				envelope: {
					subject: "Lunch",
					from: [{ normalizedEmail: "sender@example.com" }],
					replyTo: [],
					to: [],
					cc: [],
				},
				references: [],
				bodyParts: [],
			} as unknown as RemitImapDescribeMessageResponse,
			onDraftCreated: () => undefined,
			onClose: () => undefined,
		}),
		new Promise((resolve) => {
			answerSession = resolve;
		}),
	);
	await harness?.wait(50);
	assert.equal(subject(), "");

	answerSession();
	await harness?.waitFor(() => subject() !== "", "the kept edits are back");
	assert.equal(subject(), "Kept for the reply");
	assert.equal(
		harness?.query('[aria-label="Remove sender@example.com"]'),
		null,
	);
});

it("saves a forward that got its original in this tab as complete", async () => {
	const textBody = "Have a look.\n\nThe original.";
	keep("draft-a", "Fwd: Lunch", {
		textBody,
		htmlBody: "",
		missingOriginalId: null,
	});
	mount(() => ({
		...draft("draft-a", "Fwd: Lunch"),
		missingOriginalId: "msg-1",
	}));
	await harness?.waitFor(
		() => http?.calls.some((call) => call.method === "PATCH") ?? false,
		"the kept text is saved",
		5000,
	);
	const saved = http?.calls.find((call) => call.method === "PATCH")?.body;
	assert.equal(saved?.textBody, textBody);
	assert.equal(saved?.missingOriginalId, null);
});
