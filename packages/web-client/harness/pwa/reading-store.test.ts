import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { locks } from "node:worker_threads";
import { IDBKeyRange, indexedDB } from "fake-indexeddb";
import { wipeDownloads } from "../../src/lib/offline-choice";
import { OfflineUnavailableError } from "../../src/lib/offline-error";
import { OfflineRuntime } from "../../src/lib/offline-runtime";
import {
	acceptBound,
	type Binding,
	OFFLINE_FORMAT,
	type Partition,
	writeOfflineRecord,
} from "../../src/lib/offline-store";
import { respondReading } from "./reading-store";

Object.defineProperty(navigator, "locks", { value: locks });
Object.assign(globalThis, {
	indexedDB,
	IDBKeyRange,
	caches: { keys: async () => [], delete: async () => true },
	// This browser answered Yes; a session check creates storage only then.
	localStorage: (() => {
		const items = new Map([["remit:offline", "yes"]]);
		return {
			getItem: (key: string) => items.get(key) ?? null,
			setItem: (key: string, value: string) => items.set(key, value),
		};
	})(),
	// Suspended tabs miss broadcasts; only durable state may revoke them.
	BroadcastChannel: class {
		onmessage = null;
		postMessage() {}
		close() {}
	},
});

const origin = "http://localhost";
const url = `${origin}/api/mailboxes/inbox/threads?order=desc`;
const tenantA: Binding = { key: "a", generation: "gen-a", epoch: "epoch-a" };
const tenantB: Binding = { key: "b", generation: "gen-b", epoch: "epoch-b" };

const bind = async (binding: Binding) => {
	await writeOfflineRecord("epoch", binding.epoch);
	await writeOfflineRecord("partition", {
		...binding,
		format: OFFLINE_FORMAT,
	} satisfies Partition);
};
const json = (key: string, body = `{"tenant":"${key}"}`) =>
	new Response(body, {
		headers: { "content-type": "application/json", "x-remit-partition": key },
	});
const held = <T>() => {
	let release!: (value: T) => void;
	const promise = new Promise<T>((resolve) => {
		release = resolve;
	});
	return { promise, release };
};
const bound = (header: string, at = url) =>
	new Request(at, { headers: { "x-remit-binding": header } });
const respond = async (
	binding: Binding,
	tell: (type: string) => Promise<void> = async (type) => assert.fail(type),
) => {
	const saves: Promise<unknown>[] = [];
	const response = await respondReading(
		bound(JSON.stringify(binding)),
		origin,
		(work) => saves.push(work),
		tell,
	);
	assert.ok(response);
	return { response, saved: Promise.all(saves) };
};
test("a tab bound to A neither reads B's records nor gets B's 200 after a takeover", async () => {
	const ignore = async () => {};
	assert.equal(
		respondReading(
			bound(JSON.stringify(tenantA), `${origin}/api/settings/threads`),
			origin,
			ignore,
			ignore,
		),
		undefined,
	);
	for (const header of ["{}", "null", "{"])
		assert.equal(
			(await respondReading(bound(header), origin, ignore, ignore))?.status,
			409,
		);

	await bind(tenantA);
	mock.method(globalThis, "fetch", async () => json("a"));
	const own = await respond(tenantA);
	await own.saved;
	assert.equal(await own.response.text(), '{"tenant":"a"}');
	assert.equal(own.response.headers.get("x-remit-binding"), "checked");
	mock.method(
		globalThis,
		"fetch",
		async () =>
			new Response("pending", { status: 202, headers: json("a").headers }),
	);
	const pending = (await respond(tenantA)).response;
	assert.equal(pending.status, 202);
	assert.equal(pending.headers.get("x-remit-binding"), "checked");
	mock.method(globalThis, "fetch", async () => json("b"));
	assert.equal((await respond(tenantA)).response.status, 409);

	const network = held<Response>();
	mock.method(globalThis, "fetch", () => network.promise);
	const told: string[] = [];
	const beforeSwitch = respond(tenantA, async (type) => {
		told.push(type);
	});
	await wipeDownloads();
	await bind(tenantB);
	mock.method(globalThis, "fetch", async () => json("b"));
	await (await respond(tenantB)).saved;
	network.release(json("a"));
	const late = await beforeSwitch;
	assert.equal(await late.response.text(), '{"tenant":"a"}');
	await late.saved;
	assert.deepEqual(told, ["remit:offline-revoked"]);

	mock.method(globalThis, "fetch", async () => {
		throw new TypeError("Failed to fetch");
	});
	assert.equal((await respond(tenantA)).response.status, 409);
	const stored = (await respond(tenantB)).response;
	assert.equal(await stored.text(), '{"tenant":"b"}');
	assert.equal(stored.headers.get("x-remit-binding"), "checked");
	await wipeDownloads();
	mock.restoreAll();
});

test("an aborted request keeps its rejection over a saved reading", async () => {
	await bind(tenantA);
	mock.method(globalThis, "fetch", async () => json("a"));
	await (await respond(tenantA)).saved;
	const controller = new AbortController();
	const aborted = new DOMException("The request was aborted", "AbortError");
	mock.method(globalThis, "fetch", async () => {
		controller.abort();
		throw aborted;
	});
	const ignore = async () => {};
	await assert.rejects(
		respondReading(
			new Request(url, {
				headers: { "x-remit-binding": JSON.stringify(tenantA) },
				signal: controller.signal,
			}),
			origin,
			ignore,
			ignore,
		) ?? assert.fail("not a bound reading"),
		(error) => error === aborted,
	);
	await wipeDownloads();
	mock.restoreAll();
});

test("a save and a session check held until after the wipe leave storage empty", async () => {
	const session = held<Response>();
	const checking = held<void>();
	const body = held<string>();
	let sessions = 0;
	mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
		if (String(input).endsWith("/api/session")) {
			if (sessions++ > 0) return json("a", '{"partitionKey":"a"}');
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
			{ headers: json("a").headers },
		);
	});
	const options = { sessionUrl: `${origin}/api/session`, reauthenticate() {} };
	const staleTab = new OfflineRuntime(options).verify();
	await checking.promise;
	const tab = new OfflineRuntime(options);
	assert.equal(await tab.verify(), true);
	const { partition } = tab.state;
	assert.ok(partition);
	const told: string[] = [];
	const { response, saved } = await respond(partition, async (type) => {
		told.push(type);
	});

	await tab.removeDownloads();
	body.release('{"tenant":"a"}');
	session.release(json("a", '{"partitionKey":"a"}'));
	assert.equal(response.status, 200);
	assert.equal(await staleTab, false);
	await saved;
	assert.deepEqual(told, ["remit:offline-revoked"]);
	// The wipe deletes the database, and nothing held across it recreates one.
	assert.deepEqual(
		(await indexedDB.databases()).map(({ name }) => name),
		[],
	);
	mock.restoreAll();
});

test("the page skips its storage check only on a response the worker marked", async () => {
	await bind(tenantA);
	await wipeDownloads();
	await assert.rejects(
		acceptBound(json("a"), tenantA),
		OfflineUnavailableError,
	);
	const marked = json("a");
	marked.headers.set("x-remit-binding", "checked");
	await acceptBound(marked, tenantA);
});

test("the downloads list holds this generation's describe records only", async () => {
	await bind(tenantA);
	await writeOfflineRecord("api:gen-a:/api/messages/m1", {
		body: '{"id":1}',
		type: "application/json",
	});
	await writeOfflineRecord("api:gen-a:/api/messages/m2", {
		body: '{"id":2}',
		type: "application/json",
	});
	await writeOfflineRecord("api:gen-a:/api/messages/m1/parts", {
		body: '{"part":1}',
		type: "application/json",
	});
	await writeOfflineRecord("api:gen-a:/api/threads/t1/messages", {
		body: '{"thread":1}',
		type: "application/json",
	});
	await writeOfflineRecord("api:gen-old:/api/messages/m3", {
		body: '{"id":3}',
		type: "application/json",
	});
	mock.method(globalThis, "fetch", async () => assert.fail("network"));
	const ignore = async () => {};
	const list = (binding: Binding) =>
		respondReading(
			bound(JSON.stringify(binding), `${origin}/api/offline/downloads`),
			origin,
			ignore,
			ignore,
		);
	const response = await list(tenantA);
	assert.ok(response);
	assert.equal(await response.text(), '[{"id":1},{"id":2}]');
	assert.equal(response.headers.get("x-remit-partition"), "a");
	assert.equal(response.headers.get("x-remit-binding"), "checked");
	assert.equal((await list({ ...tenantA, epoch: "old" }))?.status, 409);
	await wipeDownloads();
	mock.restoreAll();
});

test("a held storage lock does not delay a stored read", async () => {
	await bind(tenantA);
	mock.method(globalThis, "fetch", async () => json("a"));
	await (await respond(tenantA)).saved;
	mock.method(globalThis, "fetch", async () => {
		throw new TypeError("Failed to fetch");
	});
	const lock = held<void>();
	const holding = navigator.locks.request(
		"remit-offline-storage",
		() => lock.promise,
	);
	const stored = (await respond(tenantA)).response;
	assert.equal(await stored.text(), '{"tenant":"a"}');
	lock.release();
	await holding;
	await wipeDownloads();
	mock.restoreAll();
});

test("a 200 from another tenant is refused without reading storage", async () => {
	await bind(tenantA);
	mock.method(globalThis, "fetch", async () => json("b"));
	const opens = mock.method(indexedDB, "open");
	const { response } = await respond(tenantA);
	assert.equal(response.status, 409);
	assert.equal(response.headers.get("x-remit-binding"), "stale");
	mock.method(
		globalThis,
		"fetch",
		async () =>
			new Response("gone", { status: 404, headers: json("b").headers }),
	);
	assert.equal((await respond(tenantA)).response.status, 409);
	mock.method(
		globalThis,
		"fetch",
		async () => new Response(null, { status: 401 }),
	);
	const refused = (await respond(tenantA)).response;
	assert.equal(refused.status, 401);
	assert.equal(refused.headers.get("x-remit-binding"), "checked");
	assert.equal(opens.mock.callCount(), 0);
	mock.restoreAll();
	await wipeDownloads();
});

test("an expired session's redirect reaches the page as a 401, not a stored reading", async () => {
	await bind(tenantA);
	mock.method(globalThis, "fetch", async () => json("a"));
	await (await respond(tenantA)).saved;
	mock.method(globalThis, "fetch", async () =>
		Object.defineProperty(new Response(null), "type", {
			value: "opaqueredirect",
		}),
	);
	const { response } = await respond(tenantA);
	assert.equal(response.status, 401);
	assert.equal(response.headers.get("x-remit-binding"), "checked");
	assert.equal(await response.text(), "");
	await wipeDownloads();
	mock.restoreAll();
});
