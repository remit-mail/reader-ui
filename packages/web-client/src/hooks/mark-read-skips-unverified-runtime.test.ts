import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { installOfflineRuntime, offerOffline } from "../lib/offline-runtime";
import { createDomHarness } from "../test-support/dom";
import { makeThreadMessage } from "../test-support/fixtures";
import { mockFetch } from "../test-support/http";
import { useMarkAsRead } from "./useMarkAsRead";
import "../lib/client";

Object.defineProperty(globalThis, "self", {
	configurable: true,
	value: window,
});

const Reader = () => {
	useMarkAsRead({
		messages: [makeThreadMessage({ messageId: "downloaded" })],
		expandedIds: new Set(["tm-downloaded"]),
		threadId: "thread-1",
		mailboxId: "mbx-inbox",
	});
	return null;
};

test("reading downloads offline with an unverified runtime marks nothing and shows no banner", async (t) => {
	const options = { sessionUrl: "/api/session", reauthenticate: () => {} };
	offerOffline(options);
	const runtime = installOfflineRuntime(options);
	const online = Object.getOwnPropertyDescriptor(navigator, "onLine");
	Object.defineProperty(navigator, "onLine", {
		configurable: true,
		get: () => false,
	});
	const http = mockFetch(() => ({}));
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
		(Reflect.get(runtime, "channel") as BroadcastChannel).close();
		if (online) Object.defineProperty(navigator, "onLine", online);
		else Reflect.deleteProperty(navigator, "onLine");
	});

	dom.renderApp(createElement(Reader));
	await dom.wait(3300);

	assert.deepEqual(
		http.calls.filter((call) => call.body?.messageIds !== undefined),
		[],
	);
	assert.doesNotMatch(dom.text(), /Couldn't mark/);
});
