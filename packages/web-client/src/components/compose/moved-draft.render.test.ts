import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { BroadcastChannel } from "node:worker_threads";
import { outboxDetailOperationsGetOutboxMessageOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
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
let http: HttpMock;
let closed = 0;
let moved = false;
const closeRequestRef: { current: (() => Promise<boolean>) | null } = {
	current: null,
};

afterEach(() => {
	harness.close();
	http.restore();
	window.sessionStorage.clear();
});

function Composer() {
	const [open, setOpen] = useState(true);
	return open
		? createElement(ComposeForm, {
				mode: "new",
				account,
				outboxMessageId: "draft-a",
				onDraftCreated: () => undefined,
				onClose: () => {
					closed += 1;
					setOpen(false);
				},
				closeRequestRef,
			})
		: null;
}
const mount = () => {
	http = mockFetch((call) => {
		if (call.path === "/api/session")
			return new Response(JSON.stringify({ partitionKey: "P" }), {
				headers: { "content-type": "application/json" },
			});
		if (call.path.endsWith("/config")) return { accounts: [account] };
		if (!call.path.includes("/draft-a")) return {};
		return moved ? gone() : saved;
	});
	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: createRouter({
				routeTree: createRootRoute(),
				history: createMemoryHistory({ initialEntries: ["/"] }),
			}) as unknown as AnyRouter,
			// biome-ignore lint/correctness/noChildrenProp: required prop
			children: createElement(ComposeProvider, null, createElement(Composer)),
		}),
	);
};
const subject = () =>
	harness.query<HTMLInputElement>("input[data-subject-field]")?.value;
const kept = () => window.sessionStorage.getItem("remit:unsaved-draft:draft-a");
const open = async () => {
	closed = 0;
	moved = false;
	mount();
	await harness.waitFor(() => subject() === "Saved", "open");
	await harness.wait(100);
};
const type = (text: string) => {
	const field = harness.query<HTMLInputElement>("input[data-subject-field]");
	assert.ok(field);
	harness.type(field, text);
};
const TYPED = "Typed after the move";

describe("typed text on a draft that moved to another account", () => {
	it("is still on screen after a reload", async () => {
		await open();
		moved = true;
		type(TYPED);
		await harness.wait(2600);
		assert.ok(kept()?.includes(TYPED));
		harness.close();
		http.restore();
		mount();
		await harness.wait(1000);
		assert.equal(closed, 0);
		assert.equal(subject(), TYPED);
	});

	it("is still on screen after an inline image asked for a new link", async () => {
		await open();
		moved = true;
		type(TYPED);
		await harness.queryClient
			.fetchQuery({
				...outboxDetailOperationsGetOutboxMessageOptions({
					path: { outboxMessageId: "draft-a" },
				}),
				staleTime: 0,
				retry: false,
			})
			.catch(() => {});
		await harness.wait(300);
		assert.equal(closed, 0);
		assert.equal(subject(), TYPED);
	});
});
