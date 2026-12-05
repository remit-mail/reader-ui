import assert from "node:assert/strict";
import { test } from "node:test";
import { act, createElement } from "react";
import { ErrorBannerProvider } from "../components/ui/ErrorBannerProvider";
import { installOfflineRuntime, offerOffline } from "../lib/offline-runtime";
import { PREPARE_UPDATE, RELEASE_UPDATE } from "../lib/pwa-protocol";
import { installPwaUpdateCoordinator } from "../lib/pwa-update";
import { isSignedOut } from "../lib/signed-out";
import { createDomHarness } from "../test-support/dom";
import { mockFetch } from "../test-support/http";
import { useSaveDraft } from "./useSaveDraft";
import "../lib/client";

Object.defineProperty(globalThis, "self", {
	configurable: true,
	value: window,
});

// A prepared update makes the runtime's check read only the session, so its
// refusal reaches the renewal gate without the storage a browser provides.
const prepareUpdate = () => {
	const original = Object.getOwnPropertyDescriptor(navigator, "serviceWorker");
	const sw = Object.assign(new EventTarget(), {
		register: () => new Promise<never>(() => {}),
	});
	Object.defineProperty(navigator, "serviceWorker", {
		configurable: true,
		value: sw,
	});
	installPwaUpdateCoordinator(() => false);
	const { port1 } = new MessageChannel();
	sw.dispatchEvent(
		new MessageEvent("message", { data: PREPARE_UPDATE, ports: [port1] }),
	);
	return () => {
		sw.dispatchEvent(new MessageEvent("message", { data: RELEASE_UPDATE }));
		port1.close();
		if (original) Object.defineProperty(navigator, "serviceWorker", original);
		else Reflect.deleteProperty(navigator, "serviceWorker");
	};
};

test("with the runtime refusing its session, a scheduled draft save renews once and shows no notice", async (t) => {
	let renewals = 0;
	const options = {
		sessionUrl: "/api/session",
		reauthenticate: () => {},
		renewSession: () => {
			renewals++;
			return true;
		},
	};
	offerOffline(options);
	const runtime = installOfflineRuntime(options);
	const http = mockFetch(() => new Response(null, { status: 401 }));
	const release = prepareUpdate();
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		release();
		http.restore();
		(Reflect.get(runtime, "channel") as BroadcastChannel).close();
	});
	let save!: ReturnType<typeof useSaveDraft>["saveDraft"];
	function Writer() {
		save = useSaveDraft({
			outboxMessageId: "draft-one",
			onDraftCreated: () => undefined,
		}).saveDraft;
		return null;
	}
	dom.renderApp(
		createElement(ErrorBannerProvider, null, createElement(Writer)),
	);
	await dom.flush();
	act(() =>
		save({
			accountId: "acc-1",
			toAddresses: ["friend@example.com"],
			subject: "Typed while the session lapsed",
		}),
	);

	await dom.waitFor(() => renewals === 1, "the save's check renews", 5000);
	await dom.wait(50);
	assert.equal(renewals, 1);
	assert.equal(isSignedOut(), false);
});
