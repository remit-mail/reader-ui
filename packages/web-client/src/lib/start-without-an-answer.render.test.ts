/**
 * The app starts in a browser that keeps mail and says it is online, while the
 * server gives no answer. `worker` stands in for the service worker, whose own
 * part is in `harness/pwa/reading-store.test.ts`.
 */

import "../test-support/client-router";
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { BroadcastChannel, locks } from "node:worker_threads";
import { client } from "@remit/api-http-client/client.gen.ts";
import { onlineManager } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { indexedDB } from "fake-indexeddb";
import { act, createElement, Fragment } from "react";
import { createAppRouter } from "../router";
import { createShellQueryClient } from "../shell/query-client";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import {
	makeAccount,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
} from "../test-support/fixtures";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../test-support/http";
import { OfflineProvider } from "./OfflineProvider";
import { installOfflineRuntime } from "./offline-runtime";
import { OFFLINE_FORMAT, writeOfflineRecords } from "./offline-store";
import { checkSession, installSession, sessionFetch } from "./session";
import { noopTelemetry } from "./telemetry";

// jsdom lays nothing out, and a list without a height renders no rows.
Object.defineProperty(HTMLElement.prototype, "offsetHeight", { value: 600 });
Object.defineProperties(navigator, {
	locks: { value: locks },
	storage: { value: { estimate: async () => ({ usage: 0 }) } },
	serviceWorker: {
		value: Object.assign(new EventTarget(), {
			controller: {},
			getRegistrations: async () => [],
		}),
	},
});
Object.defineProperty(document, "visibilityState", { value: "visible" });
Object.assign(globalThis, {
	indexedDB,
	caches: { keys: async () => [], delete: async () => true },
	localStorage: window.localStorage,
	sessionStorage: window.sessionStorage,
	BroadcastChannel: class extends BroadcastChannel {
		constructor(name: string) {
			super(name);
			this.unref();
		}
	},
});

// The worker binds the requests under the address that a host serves.
client.setConfig({ baseUrl: `${location.origin}/api` });

const KEY = "tenant-a";
const SAVED = "Saved garden plans";
const NEW = "New garden plans";
const LIMIT = 60;

const list = (subject: string) => ({
	items: [
		makeThreadMessage({
			messageId: "msg-1",
			threadId: "thread-1",
			mailboxId: "mbx-1",
			subject,
		}),
	],
});
const json = (body: unknown, headers: Record<string, string> = {}) =>
	new Response(JSON.stringify(body), {
		headers: {
			"content-type": "application/json",
			"x-remit-partition": KEY,
			...headers,
		},
	});

const healthy = ({ path }: HttpCall): Response => {
	if (path === "/api/session")
		return json({ partitionKey: KEY, expiresAt: null });
	if (path.endsWith("/config"))
		return json({ accounts: [makeAccount({ accountId: "acc-1" })] });
	if (path.endsWith("/sidebar"))
		return json(
			makeSidebar([makeMailbox({ mailboxId: "mbx-1", fullPath: "Projects" })]),
		);
	if (path.endsWith("/threads")) return json(list(NEW));
	if (path.endsWith("/sync")) return json({ triggered: true, requestedAt: 0 });
	return httpError(404);
};
const refused = () => Promise.reject(new TypeError("Failed to fetch"));

type Server = (call: HttpCall) => Response | Promise<Response>;

/** The worker asks the server for a reading, and has one list saved. */
const worker =
	(server: () => Server) =>
	async (call: HttpCall): Promise<Response> => {
		const answer = new Promise<Response>((resolve, reject) => {
			const lost = () => reject(call.signal?.reason);
			if (call.signal?.aborted) lost();
			call.signal?.addEventListener("abort", lost);
			if (call.headers["x-remit-saved"]) reject(new TypeError("Saved only"));
			else Promise.resolve(server()(call)).then(resolve, reject);
		});
		if (!call.headers["x-remit-binding"]) return answer;
		return answer.catch((error) => {
			if (call.signal?.aborted || !call.path.endsWith("/threads")) throw error;
			return json(list(SAVED), {
				"x-remit-binding": "checked",
				"x-remit-saved": "only",
			});
		});
	};

let dom: DomHarness;
let http: HttpMock;
let server: Server;
const shown: string[] = [];
const signedOut = mock.fn();
const limit = mock.method(AbortSignal, "timeout", () => {
	const ending = new AbortController();
	setTimeout(
		() => ending.abort(new DOMException("Too late", "TimeoutError")),
		LIMIT,
	);
	return ending.signal;
});

beforeEach(async () => {
	await writeOfflineRecords({
		partition: { key: KEY, generation: "gen-a", format: OFFLINE_FORMAT },
	});
});
afterEach(() => {
	dom.close();
	http.restore();
	installOfflineRuntime();
	onlineManager.setOnline(true);
	shown.length = 0;
});

const start = (answer: Server): void => {
	server = answer;
	http = mockFetch(worker(() => server));
	const options = { sessionUrl: "/api/session" };
	const runtime = installOfflineRuntime(options)!;
	const queryClient = createShellQueryClient(true);
	installSession({
		...options,
		getToken: async () => null,
		signInUrl: "/",
		stop: () => dom.unmount(),
		afterSignOut: signedOut,
	});
	dom = createDomHarness({ queryClient, viewportWidth: 390 });
	new MutationObserver(() => shown.push(dom.text())).observe(dom.container, {
		childList: true,
		subtree: true,
		characterData: true,
	});
	const router = createAppRouter(
		queryClient,
		noopTelemetry,
		createMemoryHistory({ initialEntries: ["/mail/inbox"] }),
	);
	dom.renderApp(
		createElement(OfflineProvider, {
			runtime,
			gate: Fragment,
			// biome-ignore lint/correctness/noChildrenProp: no JSX in a `.ts` test, and createElement's variadic children do not satisfy a required prop
			children: createElement(RouterProvider, { router } as never),
		}),
	);
};
const everShown = (text: string | RegExp) =>
	shown.some((page) => page.match(text));

describe("a start without an answer from the server", () => {
	const silences: Record<string, Server> = {
		"a refused connection or an unknown host name": refused,
		"a server that never answers": () => new Promise(() => {}),
	};
	for (const status of [502, 503, 504])
		silences[`a proxy that answers ${status}`] = () =>
			new Response("<h1>Bad gateway</h1>", {
				status,
				headers: { "content-type": "text/html" },
			});

	for (const [what, silence] of Object.entries(silences))
		it(`shows the saved mail after ${what}, and new mail once it answers`, async () => {
			start(silence);
			await dom.waitFor(() => dom.text().includes(SAVED), SAVED, 1_500);
			await dom.wait(LIMIT * 2);
			assert.match(dom.text(), new RegExp(SAVED));
			assert.ok(!everShown(/Couldn't|Failed to fetch|could not/));
			assert.equal(onlineManager.isOnline(), false);

			// What a person does fails at once, and never leaves the browser.
			const sent = http.calls.length;
			await assert.rejects(
				sessionFetch("/api/messages/flags", { method: "POST" }),
				{ name: "NetworkError" },
			);
			assert.equal(http.calls.length, sent);

			server = healthy;
			await act(async () => {
				await checkSession();
			});
			assert.equal(onlineManager.isOnline(), true);
			await dom.waitFor(() => http.to("/config").length > 1, "the account");
			await act(() => dom.queryClient.invalidateQueries());
			await dom.waitFor(() => dom.text().includes(NEW), NEW, 1_500);
			assert.ok(!everShown(/Couldn't|Failed to fetch|could not/));
		});

	it("waits for the session check no longer than five seconds", () => {
		assert.ok(limit.mock.callCount() > 0);
		for (const { arguments: args } of limit.mock.calls)
			assert.ok(Number((args as unknown[])[0]) <= 5_000);
	});

	it("asks again every five seconds while the page is open", async (t) => {
		const repeat = globalThis.setInterval;
		t.mock.method(globalThis, "setInterval", (work: () => void, ms: number) =>
			repeat(work, ms === 5_000 ? 20 : ms),
		);
		start(refused);
		await dom.waitFor(() => !onlineManager.isOnline(), "no answer", 1_500);
		server = healthy;
		await dom.waitFor(() => onlineManager.isOnline(), "an answer", 1_500);
	});
});

describe("a server that answers", () => {
	it("keeps the failure of one request to that request", async () => {
		start((call) =>
			call.path.endsWith("/config")
				? new Response(null, { status: 503 })
				: healthy(call),
		);
		await dom.waitFor(
			() => dom.text().includes("Couldn't load your account"),
			"the failure",
			5_000,
		);
		assert.equal(onlineManager.isOnline(), true);
	});

	// Last: a session ends once in the life of a page.
	it("shows no saved mail when nobody is signed in, also when the lists get no answer", async () => {
		start(async (call) => {
			if (call.path.endsWith("/config")) return healthy(call);
			if (call.path !== "/api/session") return refused();
			await new Promise((resolve) => setTimeout(resolve, LIMIT / 2));
			return new Response(null, { status: 401 });
		});
		await dom.waitFor(
			() => signedOut.mock.callCount() === 1,
			"the sign-in",
			5_000,
		);
		assert.ok(
			http.calls.some(({ path }) => path.endsWith("/threads")),
			"the list was asked for",
		);
		assert.ok(!everShown(SAVED));
		assert.equal(onlineManager.isOnline(), true);
		assert.deepEqual(await indexedDB.databases(), []);
	});
});
