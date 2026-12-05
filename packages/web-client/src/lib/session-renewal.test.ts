import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
	QueryCache,
	QueryClient,
	QueryClientProvider,
} from "@tanstack/react-query";
import { createElement } from "react";
import { ClassificationPanel } from "../components/settings/classification/ClassificationPanel";
import { createDomHarness } from "../test-support/dom";
import { mockFetch } from "../test-support/http";
import { ApiError } from "./api";
import { escalate } from "./escalate";
import { installOfflineRuntime, offerOffline } from "./offline-runtime";
import { PREPARE_UPDATE, RELEASE_UPDATE } from "./pwa-protocol";
import { installPwaUpdateCoordinator, isUpdatePrepared } from "./pwa-update";
import { isSignedOut, resetSignedOut } from "./signed-out";

Object.defineProperty(globalThis, "self", {
	configurable: true,
	value: window,
});

afterEach(() => {
	resetSignedOut();
});

const lapsed = () => new ApiError("Authentication required", 401);

const offer = (renews: boolean) => {
	const renewals: string[] = [];
	const options = {
		sessionUrl: "/api/session",
		reauthenticate: () => {},
		renewSession: () => {
			renewals.push("renew");
			return renews;
		},
	};
	offerOffline(options);
	return { options, renewals };
};

test("a browser without downloads renews a lapsed session on a 401 without the notice", () => {
	const { renewals } = offer(true);
	escalate(lapsed());
	assert.deepEqual(renewals, ["renew"]);
	assert.equal(isSignedOut(), false);
});

test("a browser without downloads shows the notice only when renewal refuses", () => {
	const { renewals } = offer(false);
	escalate(lapsed());
	assert.deepEqual(renewals, ["renew"]);
	assert.equal(isSignedOut(), true);
});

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

for (const renews of [true, false])
	test(`with an update prepared, a refused session ${renews ? "renews without" : "shows"} the notice`, async (t) => {
		const { options, renewals } = offer(renews);
		const runtime = installOfflineRuntime(options);
		const http = mockFetch(() => new Response(null, { status: 401 }));
		const release = prepareUpdate();
		t.after(() => {
			release();
			http.restore();
			(Reflect.get(runtime, "channel") as BroadcastChannel).close();
		});
		assert.equal(isUpdatePrepared(), true);
		runtime.state = { ...runtime.state, verified: true };

		escalate(lapsed());
		await runtime.verify();

		assert.deepEqual(http.to("/api/session").length, 1);
		assert.deepEqual(renewals, ["renew"]);
		assert.equal(isSignedOut(), !renews);
	});

test("a classification 403 shows the load failure and never reports signed out", async (t) => {
	offer(false);
	const http = mockFetch((call) =>
		call.path.endsWith("/settings")
			? new Response(JSON.stringify({ code: "forbidden" }), {
					status: 403,
					headers: { "content-type": "application/json" },
				})
			: {},
	);
	const queryClient = new QueryClient({
		queryCache: new QueryCache({ onError: escalate }),
		defaultOptions: { queries: { retry: false } },
	});
	const view = createDomHarness();
	t.after(() => {
		view.close();
		http.restore();
	});

	view.render(
		createElement(
			QueryClientProvider,
			{ client: queryClient },
			createElement(ClassificationPanel),
		),
	);
	await view.waitFor(
		() => view.text().includes("Mail classification settings did not load"),
		"load failure shown",
	);
	assert.equal(isSignedOut(), false);
});
