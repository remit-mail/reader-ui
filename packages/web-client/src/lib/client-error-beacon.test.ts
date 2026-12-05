import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";
import { ApiError } from "./api";
import { setRouteSource } from "./client-error-beacon";
import { __resetFatalError, reportFatalError } from "./fatal-error";

const originalFetch = globalThis.fetch;
let sent: { url: string; init: RequestInit }[] = [];

beforeEach(() => {
	sent = [];
	globalThis.fetch = (async (url: string, init: RequestInit) => {
		sent.push({ url, init });
		return new Response(null, { status: 404 });
	}) as typeof fetch;
	setRouteSource(() => "/mail/$mailboxId/$threadId/");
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
		const [{ clientTime, ...body }] = bodies();
		assert.deepEqual(body, {
			kind: "escalated",
			route: "/mail/$mailboxId/$threadId/",
			status: 500,
			buildCommit: "dev",
		});
		assert.ok(!Number.isNaN(Date.parse(clientTime)));
	});

	test("no route id, no report", () => {
		setRouteSource(() => undefined);
		reportFatalError(new ApiError("Not found", 404));

		assert.equal(sent.length, 0);
	});
});
