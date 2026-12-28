import assert from "node:assert/strict";
import { test } from "node:test";
import { locks } from "node:worker_threads";
import { indexedDB } from "fake-indexeddb";
import { act, createElement } from "react";
import { OFFLINE_FORMAT, writeOfflineRecords } from "../lib/offline-store";
import { SIGN_OUT_FAILED } from "../lib/session";
import { createDomHarness } from "../test-support/dom";
import {
	type AuthAccount,
	AuthProviderProvider,
	noneAuthProvider,
	useAuthProvider,
} from "./provider";

test("a sign-out empties the browser only once the server has ended the session", async (t) => {
	const deleteCache = t.mock.fn((name: string) =>
		name === "refused"
			? Promise.reject(new Error("refused"))
			: Promise.resolve(true),
	);
	Object.defineProperty(navigator, "locks", { value: locks });
	Object.assign(globalThis, {
		indexedDB,
		caches: { keys: async () => ["refused", "taken"], delete: deleteCache },
		localStorage: window.localStorage,
		sessionStorage: window.sessionStorage,
	});
	localStorage.setItem("remit:offline", "yes");
	await writeOfflineRecords({
		partition: { key: "a", generation: "gen-a", format: OFFLINE_FORMAT },
	});

	const providerSignOut = t.mock.fn(
		(): Promise<void> => Promise.reject(new TypeError("Failed to fetch")),
	);
	let account: AuthAccount | undefined;
	const Reader = () => {
		const { Account } = useAuthProvider();
		return createElement(Account, {
			// biome-ignore lint/correctness/noChildrenProp: a render prop is not a ReactNode, so createElement's variadic children refuse it
			children: (shown) => {
				account = shown;
				return null;
			},
		});
	};
	const dom = createDomHarness();
	t.after(() => dom.close());
	dom.renderApp(
		createElement(
			AuthProviderProvider,
			{
				value: {
					...noneAuthProvider,
					Account: ({ children }) =>
						children({ email: null, signOut: providerSignOut }),
				},
			},
			createElement(Reader),
		),
	);

	await act(async () => account?.signOut());
	assert.ok(dom.text().includes(SIGN_OUT_FAILED));
	assert.equal(deleteCache.mock.callCount(), 0);
	assert.equal(localStorage.getItem("remit:offline"), "yes");

	providerSignOut.mock.mockImplementation(() => Promise.resolve());
	await account?.signOut();
	assert.equal(providerSignOut.mock.callCount(), 2);
	assert.equal(deleteCache.mock.callCount(), 2);
	assert.deepEqual(await indexedDB.databases(), []);
	assert.equal(localStorage.length, 0);
});
