import assert from "node:assert/strict";
import { test } from "node:test";
import { locks } from "node:worker_threads";
import { indexedDB } from "fake-indexeddb";
import { leaveWhenHostHasNoWorker } from "./offline-choice";
import {
	OFFLINE_FORMAT,
	offlineRecord,
	writeOfflineRecords,
} from "./offline-store";
import { registerUpdateBlocker } from "./pwa-update";

test("the worker and the saved mail go only when the host has no worker and no work is unsaved", async (t) => {
	const unregister = t.mock.fn(async () => true);
	Object.defineProperties(navigator, {
		serviceWorker: {
			value: { getRegistration: async () => ({ unregister }) },
			configurable: true,
		},
		locks: { value: locks },
	});
	t.after(() => Reflect.deleteProperty(navigator, "serviceWorker"));
	Object.assign(globalThis, { indexedDB, caches: { keys: async () => [] } });
	const partition = { key: "a", generation: "a", format: OFFLINE_FORMAT };
	await writeOfflineRecords({ partition });
	const answer = (host: () => Promise<Response>) =>
		t.mock.method(globalThis, "fetch", host);
	const stays = async () => {
		await leaveWhenHostHasNoWorker();
		assert.equal(unregister.mock.callCount(), 0);
		assert.deepEqual(await offlineRecord("partition"), partition);
	};

	answer(async () => {
		throw new TypeError("Failed to fetch");
	});
	await stays();
	for (const status of [200, 502]) {
		answer(async () => new Response("", { status }));
		await stays();
	}
	answer(async () => new Response("not found", { status: 404 }));
	const saved = registerUpdateBlocker(() => true);
	await stays();
	saved();

	await leaveWhenHostHasNoWorker();
	assert.equal(unregister.mock.callCount(), 1);
	assert.equal(await offlineRecord("partition"), undefined);
});
