import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, mock, test } from "node:test";
import { escalate } from "./escalate";
import {
	isSignedOut,
	reportSignedOut,
	resetSignedOut,
	setSessionRecovery,
	subscribeSignedOut,
} from "./signed-out";

const MINUTE = 60_000;
// Each test starts an hour after the last, so the once-a-minute guard of one
// test never reaches into the next.
let now = Date.UTC(2026, 11, 2, 10, 0);

/** A host renewal the test settles by hand, like a network round trip. */
const pendingRenewal = () => {
	const calls: Array<(renewed: boolean) => void> = [];
	const reject: Array<(error: unknown) => void> = [];
	return {
		calls,
		reject,
		renew: () =>
			new Promise<boolean>((resolve, fail) => {
				calls.push(resolve);
				reject.push(fail);
			}),
	};
};

const settle = () => new Promise<void>((resolve) => setImmediate(resolve));

describe("reportSignedOut", () => {
	let shown: boolean[];
	let unsubscribe: () => void;
	beforeEach(() => {
		now += 60 * MINUTE;
		mock.timers.enable({ apis: ["Date"], now });
		shown = [];
		unsubscribe = subscribeSignedOut((signedOut) => shown.push(signedOut));
	});
	afterEach(() => {
		unsubscribe();
		setSessionRecovery({});
		resetSignedOut();
		mock.timers.reset();
	});

	test("without a host renewal, shows the notice at once", () => {
		reportSignedOut();
		assert.equal(isSignedOut(), true);
		assert.deepEqual(shown, [true]);
	});

	test("renews first and stays quiet when the renewal succeeds", async () => {
		const host = pendingRenewal();
		setSessionRecovery({ renew: host.renew });
		reportSignedOut();
		assert.equal(host.calls.length, 1);
		assert.equal(isSignedOut(), false);
		host.calls[0](true);
		await settle();
		assert.equal(isSignedOut(), false);
		assert.deepEqual(shown, []);
	});

	test("shows the notice only once the renewal fails", async () => {
		const host = pendingRenewal();
		setSessionRecovery({ renew: host.renew });
		reportSignedOut();
		await settle();
		assert.deepEqual(shown, []);
		host.calls[0](false);
		await settle();
		assert.equal(isSignedOut(), true);
		assert.deepEqual(shown, [true]);
	});

	test("a renewal that throws counts as failed, never as pending", async () => {
		const host = pendingRenewal();
		setSessionRecovery({ renew: host.renew });
		reportSignedOut();
		host.reject[0](new Error("renewal frame refused"));
		await settle();
		assert.equal(isSignedOut(), true);
	});

	test("refusals during one renewal share it", async () => {
		const host = pendingRenewal();
		setSessionRecovery({ renew: host.renew });
		reportSignedOut();
		reportSignedOut();
		escalate({ status: 401 });
		assert.equal(host.calls.length, 1);
		host.calls[0](true);
		await settle();
		assert.equal(isSignedOut(), false);
	});

	test("renews at most once a minute, then shows the notice", async () => {
		const host = pendingRenewal();
		setSessionRecovery({ renew: host.renew });
		reportSignedOut();
		host.calls[0](true);
		await settle();

		mock.timers.tick(MINUTE - 1);
		reportSignedOut();
		await settle();
		assert.equal(host.calls.length, 1);
		assert.equal(isSignedOut(), true);

		// Continuing to read dismisses the notice but not the check: the next
		// refusal past the minute renews again.
		resetSignedOut();
		mock.timers.tick(1);
		reportSignedOut();
		assert.equal(host.calls.length, 2);
		assert.equal(isSignedOut(), false);
		host.calls[1](true);
		await settle();
		assert.equal(isSignedOut(), false);
	});

	test("a 401 reaching escalate renews before any notice", async () => {
		const host = pendingRenewal();
		setSessionRecovery({ renew: host.renew });
		escalate({ status: 403 });
		assert.equal(host.calls.length, 0);
		escalate({ status: 401 });
		assert.equal(host.calls.length, 1);
		assert.equal(isSignedOut(), false);
		host.calls[0](false);
		await settle();
		assert.equal(isSignedOut(), true);
	});

	test("offline, a refusal neither renews nor shows the notice", async () => {
		const host = pendingRenewal();
		setSessionRecovery({ renew: host.renew });
		const onLine = Object.getOwnPropertyDescriptor(navigator, "onLine");
		Object.defineProperty(navigator, "onLine", {
			value: false,
			configurable: true,
		});
		try {
			reportSignedOut();
			await settle();
		} finally {
			if (onLine) Object.defineProperty(navigator, "onLine", onLine);
			else delete (navigator as { onLine?: boolean }).onLine;
		}
		assert.equal(host.calls.length, 0);
		assert.equal(isSignedOut(), false);
	});
});
