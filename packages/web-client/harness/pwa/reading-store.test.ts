import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { locks } from "node:worker_threads";
import { IDBKeyRange, indexedDB } from "fake-indexeddb";
import { wipeDownloads } from "../../src/lib/offline-choice";
import { OfflineUnavailableError } from "../../src/lib/offline-error";
import {
	acceptBound,
	type Binding,
	DOWNLOADS_PATH,
	OFFLINE_FORMAT,
	type Partition,
	writeOfflineRecords,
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
const tenantA: Binding = { key: "a", generation: "gen-a" };
const tenantB: Binding = { key: "b", generation: "gen-b" };

const bind = async (binding: Binding) => {
	await writeOfflineRecords({
		partition: { ...binding, format: OFFLINE_FORMAT } satisfies Partition,
	});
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
	at = url,
) => {
	const saves: Promise<unknown>[] = [];
	const response = await respondReading(
		bound(JSON.stringify(binding), at),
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
	assert.equal(own.response.headers.get("x-remit-binding"), "checked");
	mock.method(
		globalThis,
		"fetch",
		async () =>
			new Response("pending", { status: 202, headers: json("a").headers }),
	);
	const pending = (await respond(tenantA)).response;
	assert.equal(pending.status, 202);
	assert.equal(pending.headers.get("x-remit-binding"), null);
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

test("a request for saved mail alone never asks the server, and the answer says what it is", async () => {
	await bind(tenantA);
	mock.method(globalThis, "fetch", async () => json("a"));
	const own = await respond(tenantA);
	await own.saved;
	assert.equal(own.response.headers.get("x-remit-saved"), null);

	const network = mock.method(globalThis, "fetch", () => assert.fail("asked"));
	const ask = (at: string) => {
		const request = bound(JSON.stringify(tenantA), at);
		request.headers.set("x-remit-saved", "only");
		const ignore = async () => {};
		return respondReading(request, origin, ignore, ignore);
	};
	const stored = await ask(url);
	assert.equal(await stored?.text(), '{"tenant":"a"}');
	assert.equal(stored?.headers.get("x-remit-saved"), "only");
	await assert.rejects(
		ask(`${origin}/api/messages/never-opened`) ?? assert.fail(),
	);
	assert.equal(network.mock.callCount(), 0);
	await wipeDownloads();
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

test("the list of downloads leaves out the text that a stored email keeps offline", async () => {
	await bind(tenantA);
	const answers = {
		"m-1": {
			message: { messageId: "m-1" },
			envelope: { subject: "Stored before" },
			bodyParts: [{ partPath: "1", contentUrl: "/content/m-1/1" }],
		},
		"m-2": {
			message: { messageId: "m-2" },
			envelope: { subject: "Stored after" },
			bodyParts: [{ partPath: "1", contentUrl: "/content/m-2/1" }],
			body: { state: "Ready", partPath: "1", content: "<p>Text</p>" },
		},
	};
	const at = (messageId: string) => `${origin}/api/messages/${messageId}`;
	for (const [messageId, answer] of Object.entries(answers)) {
		mock.method(globalThis, "fetch", async () =>
			json("a", JSON.stringify(answer)),
		);
		await (await respond(tenantA, undefined, at(messageId))).saved;
	}

	mock.method(globalThis, "fetch", async () => {
		throw new TypeError("Failed to fetch");
	});
	const list = await respond(tenantA, undefined, `${origin}${DOWNLOADS_PATH}`);
	assert.deepEqual(await list.response.json(), [
		{
			message: { messageId: "m-1" },
			envelope: { subject: "Stored before" },
			bodyParts: [{ partPath: "1", contentUrl: "/content/m-1/1" }],
		},
		{
			message: { messageId: "m-2" },
			envelope: { subject: "Stored after" },
			bodyParts: [{ partPath: "1", contentUrl: "/content/m-2/1" }],
		},
	]);
	for (const [messageId, answer] of Object.entries(answers)) {
		const stored = await respond(tenantA, undefined, at(messageId));
		assert.equal(await stored.response.text(), JSON.stringify(answer));
	}
	await wipeDownloads();
	mock.restoreAll();
});

test("a saved text outlives a later description of the same part without it", async () => {
	await bind(tenantA);
	const at = `${origin}/api/messages/m-1`;
	const text = { state: "Ready", partPath: "1", content: "<p>Text</p>" };
	const description = (contentUrl: string, partPath = "1") => ({
		bodyParts: [
			{ partPath, mediaType: "TEXT", mediaSubtype: "HTML", contentUrl },
		],
	});
	const answers = [
		{ sent: { ...description("/1?sig=a"), body: text }, body: text },
		{ sent: description("/1?sig=b"), body: text },
		{
			sent: {
				...description("/1?sig=c"),
				body: { state: "Pending", partPath: "1" },
			},
			body: text,
		},
		{ sent: description("/2?sig=d", "2"), body: undefined },
	];
	for (const { sent, body } of answers) {
		mock.method(globalThis, "fetch", async () =>
			json("a", JSON.stringify(sent)),
		);
		const online = await respond(tenantA, undefined, at);
		assert.deepEqual(await online.response.json(), sent);
		await online.saved;
		mock.method(globalThis, "fetch", async () => {
			throw new TypeError("Failed to fetch");
		});
		const offline = await respond(tenantA, undefined, at);
		assert.deepEqual(await offline.response.json(), {
			bodyParts: sent.bodyParts,
			...(body && { body }),
		});
	}
	await wipeDownloads();
	mock.restoreAll();
});
