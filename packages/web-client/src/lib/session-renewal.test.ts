import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { mockFetch } from "../test-support/http";
import { ApiError } from "./api";
import { escalate } from "./escalate";
import {
	checkSession,
	installOfflineRuntime,
	offerOffline,
} from "./offline-runtime";
import { PREPARE_UPDATE, RELEASE_UPDATE } from "./pwa-protocol";
import { installPwaUpdateCoordinator, isUpdatePrepared } from "./pwa-update";
import { isSignedOut, resetSignedOut } from "./signed-out";

globalThis.localStorage = window.localStorage;

Object.defineProperty(globalThis, "self", {
	configurable: true,
	value: window,
});

afterEach(async () => {
	resetSignedOut();
	const http = mockFetch(() => ({ partitionKey: "tenant-a" }));
	await checkSession();
	http.restore();
});

const lapsed = () => new ApiError("Authentication required", 401);

const offer = (renews: boolean) => {
	const renewals: string[] = [];
	let renewed!: () => void;
	const renewal = new Promise<void>((resolve) => {
		renewed = resolve;
	});
	const options = {
		sessionUrl: "/api/session",
		reauthenticate: () => {},
		renewSession: () => {
			renewals.push("renew");
			renewed();
			return renews;
		},
	};
	offerOffline(options);
	return { options, renewals, renewal };
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

const withoutRuntime = (status: number) =>
	mockFetch((call) =>
		call.path === "/api/session" && status === 200
			? { partitionKey: "tenant-a" }
			: new Response(null, { status }),
	);

test("concurrent 401s without the runtime make one session read, and a refused one renews without the notice", async (t) => {
	const { renewals } = offer(true);
	const http = withoutRuntime(401);
	t.after(http.restore);
	escalate(lapsed());
	escalate(lapsed());
	await settle();
	assert.equal(http.to("/api/session").length, 1);
	assert.deepEqual(renewals, ["renew"]);
	assert.equal(isSignedOut(), false);
});

test("a refusal after renewal has started reads nothing and shows no notice", async (t) => {
	const { renewals } = offer(true);
	const http = withoutRuntime(401);
	t.after(http.restore);
	escalate(lapsed());
	await settle();
	escalate(lapsed());
	await settle();
	assert.equal(http.to("/api/session").length, 1);
	assert.deepEqual(renewals, ["renew"]);
	assert.equal(isSignedOut(), false);
});

test("a 401 without the runtime whose session still reads neither renews nor shows the notice", async (t) => {
	const { renewals } = offer(true);
	const http = withoutRuntime(200);
	t.after(http.restore);
	escalate(lapsed());
	await settle();
	assert.equal(http.to("/api/session").length, 1);
	assert.deepEqual(renewals, []);
	assert.equal(isSignedOut(), false);
});

test("a refused session without the runtime shows the notice only when renewal refuses", async (t) => {
	const { renewals } = offer(false);
	const http = withoutRuntime(401);
	t.after(http.restore);
	escalate(lapsed());
	await settle();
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
		const { options, renewals, renewal } = offer(renews);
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
		await renewal;

		assert.equal(http.to("/api/session").length, 1);
		assert.equal(runtime.state.verified, false);
		assert.deepEqual(renewals, ["renew"]);
		assert.equal(isSignedOut(), !renews);
	});
