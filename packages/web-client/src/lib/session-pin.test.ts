import assert from "node:assert/strict";
import { test } from "node:test";
import { takeUnsavedEdits } from "../hooks/useSaveDraft";
import { mockFetch } from "../test-support/http";
import {
	afterSessionSettled,
	checkSession,
	installOfflineRuntime,
	offerOffline,
	verifiedPartitionKey,
} from "./offline-runtime";

Object.defineProperty(globalThis, "sessionStorage", {
	configurable: true,
	value: window.sessionStorage,
});

const keep = (draft: string, partitionKey: string) =>
	window.sessionStorage.setItem(
		`remit:unsaved-draft:${draft}`,
		JSON.stringify({
			partitionKey,
			edits: { toAddresses: [], subject: draft },
		}),
	);

const answer = (partitionKey: string) => mockFetch(() => ({ partitionKey }));

test("an entry kept under one draft is not taken by another", () => {
	keep("draft-a", "P");
	assert.equal(takeUnsavedEdits("P", "draft-b"), undefined);
	assert.equal(takeUnsavedEdits("P", "draft-a")?.subject, "draft-a");
	window.sessionStorage.clear();
});

test("a document without the runtime pins its partition and reauthenticates when it changes", async (t) => {
	let reauthentications = 0;
	offerOffline({
		sessionUrl: "/api/session",
		reauthenticate: () => {
			reauthentications++;
		},
	});
	t.after(() => window.sessionStorage.clear());

	let http = answer("P");
	assert.equal(await checkSession(), "P");
	http.restore();
	assert.equal(verifiedPartitionKey(), "P");

	keep("draft-a", "P");
	http = answer("Q");
	await checkSession();
	http.restore();
	assert.equal(reauthentications, 1);
	assert.equal(verifiedPartitionKey(), undefined);
	assert.equal(window.sessionStorage.length, 0);

	keep("draft-a", "P");
	http = answer("Q");
	await checkSession();
	http.restore();
	assert.equal(verifiedPartitionKey(), "Q");
	assert.equal(takeUnsavedEdits("Q", "draft-a"), undefined);
	assert.equal(window.sessionStorage.length, 0);
});

test("with an unverified runtime, a held write runs at once and its request gate waits instead", (t) => {
	Object.defineProperty(globalThis, "self", {
		configurable: true,
		value: window,
	});
	const options = { sessionUrl: "/api/session", reauthenticate: () => {} };
	offerOffline(options);
	const runtime = installOfflineRuntime(options);
	t.after(() => (Reflect.get(runtime, "channel") as BroadcastChannel).close());
	assert.equal(runtime.state.verified, false);
	let runs = 0;
	afterSessionSettled(() => {
		runs++;
	});
	assert.equal(runs, 1);
});
