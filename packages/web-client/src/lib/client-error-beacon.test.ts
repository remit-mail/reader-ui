import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";
import { ApiError } from "./api";
import {
	keepSignedOutReport,
	recordRouteId,
	settleSignedOutReport,
} from "./client-error-beacon";
import { __resetFatalError, reportFatalError } from "./fatal-error";
import { signOutAndWipe } from "./offline-runtime";

const originalFetch = globalThis.fetch;
let sent: { url: string; init: RequestInit }[] = [];

beforeEach(() => {
	sent = [];
	globalThis.fetch = (async (url: string, init: RequestInit) => {
		sent.push({ url, init });
		return new Response(null, { status: 404 });
	}) as typeof fetch;
	localStorage.clear();
	recordRouteId("/mail/$mailboxId/$threadId/");
});

afterEach(() => {
	globalThis.fetch = originalFetch;
	__resetFatalError();
});

const bodies = () => sent.map(({ init }) => JSON.parse(String(init.body)));

describe("client error beacon", () => {
	test("an escalated fatal posts one keepalive report of metadata only", () => {
		reportFatalError(new ApiError("Mailbox alice@example.com is gone", 500));

		assert.equal(sent.length, 1);
		const [{ url, init }] = sent;
		assert.equal(url, "http://localhost/client-errors");
		assert.equal(init.method, "POST");
		assert.equal(init.keepalive, true);
		assert.equal(init.referrerPolicy, "origin");
		const [body] = bodies();
		assert.deepEqual(Object.keys(body).sort(), [
			"buildCommit",
			"clientTime",
			"kind",
			"route",
			"status",
		]);
		assert.equal(body.kind, "escalated");
		assert.equal(body.route, "/mail/$mailboxId/$threadId/");
		assert.equal(body.status, 500);
	});

	test("a kept expiry sends once, with its first time, when the original partition returns", async () => {
		keepSignedOutReport("tenant-a");
		const first = JSON.parse(
			String(localStorage.getItem(String(localStorage.key(0)))),
		);
		await new Promise((resolve) => setTimeout(resolve, 2));
		keepSignedOutReport("tenant-a");

		settleSignedOutReport("tenant-a");
		settleSignedOutReport("tenant-a");

		assert.deepEqual(bodies(), [first.report]);
		assert.equal(first.report.kind, "signedOut");
		assert.equal(first.report.status, undefined);
		assert.equal(JSON.stringify(bodies()).includes("tenant-a"), false);
	});

	test("a different partition drops the kept expiry", () => {
		keepSignedOutReport("tenant-a");
		settleSignedOutReport("tenant-b");
		settleSignedOutReport("tenant-a");

		assert.equal(sent.length, 0);
	});

	test("an explicit sign-out drops the kept expiry", async () => {
		keepSignedOutReport("tenant-a");
		await signOutAndWipe(() => {});
		settleSignedOutReport("tenant-a");

		assert.equal(sent.length, 0);
	});
});
