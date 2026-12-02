import assert from "node:assert/strict";
import { after, afterEach, beforeEach, describe, mock, test } from "node:test";
import { locks } from "node:worker_threads";
import { indexedDB } from "fake-indexeddb";
import { escalate } from "./escalate";
import { installOfflineRuntime } from "./offline-runtime";
import {
	isSignedOut,
	recoverSession,
	resetSignedOut,
	setSessionRecovery,
} from "./signed-out";

// The edges, which jsdom lacks or the test must steer: browser storage (an
// in-memory IndexedDB), the lock manager, the network and the clock. The
// offline runtime, its store and the recovery are the real code.
Object.assign(globalThis, { indexedDB });
Object.defineProperty(navigator, "locks", { value: locks, configurable: true });

const MINUTE = 60_000;
let now = Date.UTC(2026, 11, 2, 10, 0);

/** What the edge answers on `/api/session`: the session, or Access's redirect. */
let sessionAlive = true;
const sessionRequests: string[] = [];
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input) => {
	sessionRequests.push(String(input));
	if (sessionAlive)
		return new Response(JSON.stringify({ partitionKey: "tenant-a" }), {
			headers: { "content-type": "application/json" },
		});
	const redirect = new Response(null, { status: 200 });
	Object.defineProperty(redirect, "type", { value: "opaqueredirect" });
	Object.defineProperty(redirect, "status", { value: 0 });
	return redirect;
};

const runtime = installOfflineRuntime({
	sessionUrl: "/api/session",
	reauthenticate: () => {
		throw new Error("a renewal must not change tenant");
	},
});

/** The host renewal: the login session lives, or it has ended too. */
let loginAlive = true;
let renewals = 0;
const renew = async (): Promise<boolean> => {
	renewals++;
	if (!loginAlive) return false;
	sessionAlive = true;
	return true;
};

describe("a refused session recovers through one verify-then-renew path", () => {
	beforeEach(async () => {
		now += 60 * MINUTE;
		mock.timers.enable({ apis: ["Date"], now });
		setSessionRecovery({ verify: runtime.recheck, renew });
		sessionAlive = true;
		loginAlive = true;
		renewals = 0;
		resetSignedOut();
		assert.equal(await runtime.verify(), true);
		sessionRequests.length = 0;
	});
	afterEach(() => {
		mock.timers.reset();
	});
	after(() => {
		setSessionRecovery({});
		globalThis.fetch = originalFetch;
		(runtime as unknown as { channel: BroadcastChannel }).channel.close();
	});

	test("an API 401 after the Access cookie lapsed renews and lets requests out again", async () => {
		sessionAlive = false;
		escalate({ status: 401 });
		await recoverSession();
		await runtime.authorizeNetwork("write");

		assert.equal(renewals, 1);
		assert.equal(isSignedOut(), false);
		assert.equal(runtime.state.verified, true);
		// Checked once before renewing and once after; never a third time.
		assert.deepEqual(sessionRequests, ["/api/session", "/api/session"]);
	});

	test("a 401 while the session still holds neither renews nor signs out", async () => {
		escalate({ status: 401 });
		await runtime.authorizeNetwork("GET");

		assert.equal(renewals, 0);
		assert.equal(isSignedOut(), false);
		assert.equal(runtime.state.verified, true);
	});

	test("the notice shows only when renewal really fails", async () => {
		sessionAlive = false;
		loginAlive = false;
		escalate({ status: 401 });
		await assert.rejects(runtime.authorizeNetwork("write"), /unverified/);

		assert.equal(renewals, 1);
		assert.equal(isSignedOut(), true);
	});

	test("a write after continuing to read renews and goes out, not dropped as network", async () => {
		sessionAlive = false;
		loginAlive = false;
		escalate({ status: 401 });
		await recoverSession();
		assert.equal(isSignedOut(), true);

		// "Continue reading downloaded mail", and the login session comes back.
		resetSignedOut();
		loginAlive = true;
		mock.timers.tick(MINUTE);
		const partition = await runtime.authorizeNetwork("write");

		assert.equal(partition.key, "tenant-a");
		assert.equal(renewals, 2);
		assert.equal(isSignedOut(), false);
	});

	test("a write in the unverified window inside the minute brings the notice back", async () => {
		sessionAlive = false;
		loginAlive = false;
		escalate({ status: 401 });
		await recoverSession();
		resetSignedOut();

		await assert.rejects(runtime.authorizeNetwork("write"), /unverified/);
		assert.equal(renewals, 1);
		assert.equal(isSignedOut(), true);
	});
});
