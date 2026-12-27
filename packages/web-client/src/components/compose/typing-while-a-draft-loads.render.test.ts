/**
 * The text of a draft fills the fields once it is read, and replaced what was
 * typed in them until then. Now they take nothing before it is there.
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { BroadcastChannel } from "node:worker_threads";
import { indexedDB } from "fake-indexeddb";
import { act, createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import {
	createAppRouter,
	createBrowserHistory,
	createDomHarness,
	RouterProvider,
} from "../../test-support/browser-app";
import {
	makeAccount,
	makeConfig,
	makeMailbox,
	makeSidebar,
	makeUserSettings,
} from "../../test-support/fixtures";
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";

const { installSession } = await import("../../lib/session");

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
	signInUrl: "/login",
	stop: () => {},
	sessionUrl: "/api/session",
});
globalThis.BroadcastChannel = originalChannel;

// jsdom has neither.
globalThis.ClipboardEvent ??= class extends Event {
	constructor(type: string) {
		super(type, { bubbles: true, cancelable: true });
	}
} as unknown as typeof ClipboardEvent;
Range.prototype.getBoundingClientRect ??= () => new DOMRect();

const WIDTHS = { "a phone": 390, "a desktop": 1280 };
const DRAFT = {
	outboxMessageId: "draft-1",
	accountId: "acc-1",
	fromAddress: "me@example.com",
	toAddresses: ["friend@example.com"],
	ccAddresses: [],
	bccAddresses: [],
	references: [],
	attachments: [],
	subject: "Lunch",
	textBody: "At noon?",
	status: "draft",
	createdAt: 0,
	updatedAt: 0,
};

let dom: ReturnType<typeof createDomHarness>;
let http: HttpMock;
let history: ReturnType<typeof createBrowserHistory>;
let readDraft: () => Promise<unknown>;
let readSession: () => Promise<unknown>;

beforeEach(() => {
	sessionStorage.clear();
	readDraft = async () => DRAFT;
	readSession = async () => ({ partitionKey: "tenant", expiresAt: null });
});
afterEach(async () => {
	await act(() => history.push("/mail/inbox"));
	dom.close();
	history.destroy();
	http.restore();
});

const held = () => {
	let release = (): void => undefined;
	const until = new Promise<void>((resolve) => {
		release = resolve;
	});
	return { until, release };
};

const fields = () =>
	dom.queryAll<HTMLElement>(
		"[data-testid=compose-drop-target] :is(input:not([type=file]), textarea, [contenteditable=true])",
	);
/** The fields that a browser lets somebody type in. */
const openFields = () => fields().filter((field) => !field.closest("[inert]"));
const subject = () => dom.query<HTMLInputElement>("[data-subject-field]");

const open = async (width: number, at: string) => {
	http = mockFetch(({ path, method }) => {
		if (path === "/api/session") return readSession();
		if (path === "/config")
			return makeConfig([
				makeAccount({ accountId: "acc-1", email: "me@example.com" }),
			]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar")
			return makeSidebar([
				makeMailbox({
					mailboxId: "mbx-inbox",
					accountId: "acc-1",
					fullPath: "INBOX",
				}),
			]);
		if (path.endsWith("/draft-1") && method === "GET") return readDraft();
		if (path.endsWith("/draft-1")) return DRAFT;
		return { items: [] };
	});
	dom = createDomHarness({ viewportWidth: width });
	window.history.replaceState(null, "", at);
	history = createBrowserHistory();
	dom.renderApp(
		createElement(RouterProvider, {
			router: createAppRouter(dom.queryClient, noopTelemetry, history),
		}),
	);
	await dom.waitFor(() => fields().length >= 3, "the composer", 10_000);
};

for (const [device, width] of Object.entries(WIDTHS)) {
	test(`the fields take text once the draft is there, on ${device}`, async () => {
		const answer = held();
		readDraft = () => answer.until.then(() => DRAFT);
		await open(width, "/mail/inbox/compose/draft-1");

		await dom.wait(50);
		assert.deepEqual(openFields(), []);
		assert.notEqual(
			document.activeElement?.getAttribute("data-testid"),
			"compose-send",
		);

		answer.release();
		await dom.waitFor(() => subject()?.value === "Lunch", "the draft");
		assert.deepEqual(openFields(), fields());
	});
}

test("the fields of a draft that can't be read take no text", async () => {
	let reads = 0;
	readDraft = async () => {
		reads += 1;
		return httpError(500, "Not now");
	};
	await open(WIDTHS["a phone"], "/mail/inbox/compose/draft-1");
	await dom.waitFor(() => reads === 2, "the second try", 5000);
	await dom.wait(50);

	assert.deepEqual(openFields(), []);
});

test("a new message whose kept text waits for the session takes no text", async () => {
	const answer = held();
	readSession = () => answer.until.then(() => ({ partitionKey: "tenant" }));
	sessionStorage.setItem(
		"remit:unsaved-draft:compose#1",
		JSON.stringify({ partitionKey: "tenant", edits: { subject: "Kept" } }),
	);
	await open(WIDTHS["a desktop"], "/mail/inbox/compose");

	await dom.wait(50);
	assert.deepEqual(openFields(), []);

	answer.release();
	await dom.waitFor(() => subject()?.value === "Kept", "the kept text");
	assert.deepEqual(openFields(), fields());
});
