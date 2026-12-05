import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import { outboxDetailOperationsGetOutboxMessageOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { createElement, useState } from "react";
import { checkSession, offerOffline } from "../../lib/offline-runtime";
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

const keep = (id: string, subject: string) =>
	window.sessionStorage.setItem(
		`remit:unsaved-draft:${id}`,
		JSON.stringify({
			partitionKey: "P",
			edits: { toAddresses: ["friend@example.com"], subject },
		}),
	);

offerOffline({ sessionUrl: "/api/session", reauthenticate: () => {} });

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
	const [id, setId] = useState("draft-a");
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

const mount = (answer: (path: string) => unknown) => {
	http = mockFetch((call) =>
		call.path.endsWith("/config") ? { accounts: [account] } : answer(call.path),
	);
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

const subject = (): string =>
	harness?.query<HTMLInputElement>("input[data-subject-field]")?.value ?? "";

it("loads the stored draft and keeps the entry when the first session check fails", async () => {
	keep("draft-a", "Kept subject");
	mount((path) =>
		path === "/api/session"
			? new Response(null, { status: 500 })
			: draft("draft-a", "Saved subject"),
	);
	await checkSession().catch(() => undefined);
	await harness?.waitFor(() => subject() !== "", "the draft opened");
	assert.equal(subject(), "Saved subject");
	assert.ok(window.sessionStorage.getItem("remit:unsaved-draft:draft-a"));
});

it("loads the stored draft and keeps the entry when the session check refuses", async () => {
	keep("draft-a", "Kept subject");
	mount((path) =>
		path === "/api/session"
			? new Response(null, { status: 401 })
			: draft("draft-a", "Saved subject"),
	);
	assert.equal(await checkSession(), null);
	await harness?.waitFor(() => subject() !== "", "the draft opened");
	assert.equal(subject(), "Saved subject");
	assert.ok(window.sessionStorage.getItem("remit:unsaved-draft:draft-a"));
});

it("gives another draft its own text when the first one's edits were taken", async () => {
	const pinned = mockFetch(() => ({ partitionKey: "P" }));
	await checkSession();
	pinned.restore();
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

it("loads a draft with nothing kept while the session check never answers", async () => {
	mount((path) =>
		path === "/api/session"
			? new Promise<never>(() => {})
			: draft("draft-a", "Saved subject"),
	);
	void checkSession();
	await harness?.waitFor(() => subject() !== "", "the draft opened");
	assert.equal(subject(), "Saved subject");
});
