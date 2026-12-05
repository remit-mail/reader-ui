import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { MailFreshnessProvider } from "../lib/mail-freshness";
import { checkSession, offerOffline } from "../lib/offline-runtime";
import { createDomHarness } from "../test-support/dom";
import { makeAccount } from "../test-support/fixtures";
import { mockFetch } from "../test-support/http";

test("a document without the runtime sends no background sync until its session check pins", async () => {
	offerOffline({ sessionUrl: "/api/session", reauthenticate: () => {} });
	let answerSession!: () => void;
	const sessionAnswered = new Promise<void>((resolve) => {
		answerSession = resolve;
	});
	const http = mockFetch(async ({ method, path }) => {
		if (path === "/api/session") {
			await sessionAnswered;
			return { partitionKey: "tenant-a" };
		}
		return method === "POST"
			? { triggered: true, requestedAt: Date.now() }
			: {};
	});
	const dom = createDomHarness();
	const syncs = () => http.to("/acc-1/sync").length;
	try {
		const pinned = checkSession();
		dom.renderApp(
			createElement(MailFreshnessProvider, {
				accounts: [makeAccount({ accountId: "acc-1", lastSyncAt: 0 })],
				// biome-ignore lint/correctness/noChildrenProp: the provider requires children in its props
				children: null,
			}),
		);
		await dom.wait(50);
		assert.equal(syncs(), 0);

		answerSession();
		assert.equal(await pinned, "tenant-a");
		await dom.waitFor(() => syncs() === 1, "the poll resumed after the pin");
	} finally {
		dom.close();
		http.restore();
	}
});
