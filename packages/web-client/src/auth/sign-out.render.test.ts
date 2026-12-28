import assert from "node:assert/strict";
import { test } from "node:test";
import { locks } from "node:worker_threads";
import { indexedDB } from "fake-indexeddb";
import { createElement } from "react";
import { OFFLINE_FORMAT, writeOfflineRecords } from "../lib/offline-store";
import { createDomHarness } from "../test-support/dom";
import {
	type AuthAccount,
	AuthProviderProvider,
	noneAuthProvider,
	useAuthProvider,
} from "./provider";

test("the provider signs out after the wipe settles, also when one deletion is refused", async (t) => {
	let finishDelete = (_deleted: boolean) => {};
	const heldDelete = new Promise<boolean>((resolve) => {
		finishDelete = resolve;
	});
	const deleteCache = t.mock.fn((name: string) =>
		name === "refused" ? Promise.reject(new Error("refused")) : heldDelete,
	);
	Object.defineProperty(navigator, "locks", { value: locks });
	Object.assign(globalThis, {
		indexedDB,
		caches: { keys: async () => ["refused", "held"], delete: deleteCache },
		localStorage: window.localStorage,
		sessionStorage: window.sessionStorage,
	});
	localStorage.setItem("remit:offline", "yes");
	await writeOfflineRecords({
		partition: { key: "a", generation: "gen-a", format: OFFLINE_FORMAT },
	});

	const providerSignOut = t.mock.fn();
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
	dom.render(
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

	const signedOut = account?.signOut();
	await dom.waitFor(() => deleteCache.mock.callCount() === 2);
	await dom.flush();
	assert.equal(providerSignOut.mock.callCount(), 0);

	finishDelete(true);
	await signedOut;
	assert.equal(providerSignOut.mock.callCount(), 1);
	assert.deepEqual(await indexedDB.databases(), []);
	// Only what makes a next start finish a sign-out that the server missed.
	assert.deepEqual(Object.keys(localStorage), ["remit:signing-out"]);
});
