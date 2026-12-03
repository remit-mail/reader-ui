import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { BroadcastChannel, locks } from "node:worker_threads";
import { indexedDB } from "fake-indexeddb";
import { OfflineRuntime } from "../../src/lib/offline-runtime";
import {
	OFFLINE_FORMAT,
	type Partition,
	wipeOffline,
	writeOfflineRecord,
} from "../../src/lib/offline-store";
import { type Binding, readReading, respondBound } from "./reading-store";

Object.defineProperty(navigator, "locks", { value: locks });
Object.assign(globalThis, {
	indexedDB,
	caches: { keys: async () => [], delete: async () => true },
	// The runtime's tab channel would otherwise keep the test process alive.
	BroadcastChannel: class extends BroadcastChannel {
		constructor(name: string) {
			super(name);
			this.unref();
		}
	},
});

const url = "http://localhost/api/mailboxes/inbox/threads?order=desc";
const tenantA: Binding = { key: "a", generation: "gen-a", epoch: "epoch-a" };
const tenantB: Binding = { key: "b", generation: "gen-b", epoch: "epoch-b" };

const bind = async (binding: Binding) => {
	await writeOfflineRecord("epoch", binding.epoch);
	await writeOfflineRecord("partition", {
		...binding,
		format: OFFLINE_FORMAT,
	} satisfies Partition);
};
const json = (binding: Binding, body = `{"tenant":"${binding.key}"}`) =>
	new Response(body, {
		headers: {
			"content-type": "application/json",
			"x-remit-partition": binding.key,
		},
	});
const held = <T>() => {
	let release!: (value: T) => void;
	const promise = new Promise<T>((resolve) => {
		release = resolve;
	});
	return { promise, release };
};
const respond = async (binding: Binding) => {
	const saves: Promise<unknown>[] = [];
	const response = await respondBound(
		new Request(url, {
			headers: { "x-remit-binding": JSON.stringify(binding) },
		}),
		binding,
		(work) => saves.push(work),
	);
	await Promise.all(saves);
	return response;
};
const storedKeys = () =>
	new Promise<IDBValidKey[]>((resolve, reject) => {
		const open = indexedDB.open("remit-offline", 1);
		open.onsuccess = () => {
			const request = open.result
				.transaction("data")
				.objectStore("data")
				.getAllKeys();
			request.onsuccess = () => {
				open.result.close();
				resolve(request.result);
			};
			request.onerror = () => reject(request.error);
		};
		open.onerror = () => reject(open.error);
	});

test("a tab bound to A neither reads B's records nor gets B's 200 after a takeover", async () => {
	await bind(tenantA);
	mock.method(globalThis, "fetch", async () => json(tenantA));
	assert.equal(await (await respond(tenantA)).text(), '{"tenant":"a"}');
	const network = held<Response>();
	mock.method(globalThis, "fetch", () => network.promise);
	const beforeSwitch = respond(tenantA);

	await wipeOffline();
	await bind(tenantB);
	mock.method(globalThis, "fetch", async () => json(tenantB));
	await respond(tenantB);

	network.release(json(tenantB));
	assert.equal((await beforeSwitch).status, 409);
	assert.equal((await beforeSwitch).headers.get("x-remit-binding"), "stale");
	mock.method(globalThis, "fetch", async () => {
		throw new TypeError("Failed to fetch");
	});
	assert.equal((await respond(tenantA)).status, 409);
	assert.equal((await readReading(tenantA, url))?.status, 409);
	assert.equal(
		await (await readReading(tenantB, url))?.text(),
		'{"tenant":"b"}',
	);
	await wipeOffline();
	mock.restoreAll();
});

test("a save and a session check held until after the wipe leave storage empty", async () => {
	await bind(tenantA);
	const body = held<string>();
	const session = held<Response>();
	const checking = held<void>();
	mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
		if (String(input).endsWith("/api/session")) {
			checking.release();
			return session.promise;
		}
		return new Response(
			new ReadableStream({
				async start(controller) {
					controller.enqueue(new TextEncoder().encode(await body.promise));
					controller.close();
				},
			}),
			json(tenantA),
		);
	});
	const verified = new OfflineRuntime({
		sessionUrl: "http://localhost/api/session",
		reauthenticate() {},
	}).verify();
	await checking.promise;
	const saved: Promise<unknown>[] = [];
	const response = await respondBound(new Request(url), tenantA, (work) =>
		saved.push(work),
	);

	await wipeOffline();
	body.release('{"tenant":"a"}');
	session.release(json(tenantA, '{"partitionKey":"a"}'));
	assert.equal(response.status, 200);
	assert.equal(await verified, false);
	await assert.rejects(Promise.all(saved));
	assert.deepEqual(await storedKeys(), ["epoch"]);
	mock.restoreAll();
});
