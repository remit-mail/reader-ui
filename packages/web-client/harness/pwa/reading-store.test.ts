import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { locks } from "node:worker_threads";
import { indexedDB } from "fake-indexeddb";
import { apiFetch } from "../../src/lib/api-fetch";
import { wipeDownloads } from "../../src/lib/offline-choice";
import { OfflineUnavailableError } from "../../src/lib/offline-error";
import {
	installOfflineRuntime,
	OfflineRuntime,
} from "../../src/lib/offline-runtime";
import {
	type Binding,
	OFFLINE_FORMAT,
	offlineRecord,
	type Partition,
	writeOfflineRecord,
} from "../../src/lib/offline-store";
import { respondReading } from "./reading-store";

Object.defineProperty(navigator, "locks", { value: locks });
Object.assign(globalThis, {
	indexedDB,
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
	saveFailed: () => Promise<void> = async () => assert.fail("save failed"),
) => {
	const saves: Promise<unknown>[] = [];
	const response = await respondReading(
		bound(JSON.stringify(binding)),
		origin,
		(work) => saves.push(work),
		saveFailed,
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
	mock.method(globalThis, "fetch", async () => json("b"));
	assert.equal((await respond(tenantA)).response.status, 409);

	const network = held<Response>();
	mock.method(globalThis, "fetch", () => network.promise);
	const beforeSwitch = respond(tenantA);
	await wipeDownloads();
	await bind(tenantB);
	mock.method(globalThis, "fetch", async () => json("b"));
	await (await respond(tenantB)).saved;
	network.release(json("a"));
	const late = (await beforeSwitch).response;
	assert.equal(late.status, 409);
	assert.equal(late.headers.get("x-remit-binding"), "stale");

	mock.method(globalThis, "fetch", async () => {
		throw new TypeError("Failed to fetch");
	});
	assert.equal((await respond(tenantA)).response.status, 409);
	assert.equal(
		await (await respond(tenantB)).response.text(),
		'{"tenant":"b"}',
	);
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
	let failures = 0;
	const { response, saved } = await respond(partition, async () => {
		failures++;
	});

	await tab.removeDownloads();
	body.release('{"tenant":"a"}');
	session.release(json("a", '{"partitionKey":"a"}'));
	assert.equal(response.status, 200);
	assert.equal(await staleTab, false);
	await saved;
	assert.equal(failures, 1);
	// The wipe deletes the database, and nothing held across it recreates one.
	assert.deepEqual(
		(await indexedDB.databases()).map(({ name }) => name),
		[],
	);
	mock.restoreAll();
});

test("the page binds its reading GETs, and the worker saves them by URL", async () => {
	const saves: Promise<unknown>[] = [];
	const bindings: (string | null)[] = [];
	const dispatched = new WeakSet<Request>();
	const network = (path: string) =>
		path === "/api/session" ? json("a", '{"partitionKey":"a"}') : json("a");
	// The page's fetch goes through the worker; the worker's own fetch is the network.
	mock.method(
		globalThis,
		"fetch",
		async (input: RequestInfo | URL, init?: RequestInit) => {
			if (input instanceof Request && dispatched.has(input))
				return network(new URL(input.url).pathname);
			const request = new Request(
				input instanceof Request ? input : new URL(String(input), origin),
				init,
			);
			dispatched.add(request);
			bindings.push(request.headers.get("x-remit-binding"));
			return (
				(await respondReading(
					request,
					origin,
					(work) => saves.push(work),
					async () => assert.fail("save failed"),
				)) ?? network(new URL(request.url).pathname)
			);
		},
	);
	const runtime = installOfflineRuntime({
		sessionUrl: `${origin}/api/session`,
		reauthenticate() {},
	});
	assert.equal(await runtime.verify(), true);
	const { partition } = runtime.state;
	assert.ok(partition);
	bindings.length = 0;

	assert.equal(await (await apiFetch(url)).text(), '{"tenant":"a"}');
	await apiFetch(`${origin}/api/config`);
	assert.deepEqual(bindings, [
		JSON.stringify({
			key: partition.key,
			generation: partition.generation,
			epoch: partition.epoch,
		}),
		null,
	]);
	await Promise.all(saves);
	assert.deepEqual(
		await offlineRecord(
			`api:${partition.generation}:/api/mailboxes/inbox/threads?order=desc`,
		),
		{ body: '{"tenant":"a"}', type: "application/json" },
	);

	// Another tab wiped: this tab's binding is stale without a storage check here.
	await wipeDownloads();
	await assert.rejects(apiFetch(url), OfflineUnavailableError);
	mock.restoreAll();
});
