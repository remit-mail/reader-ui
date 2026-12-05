import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import {
	configOperationsGetConfigQueryKey,
	messageOperationsDescribeMessageQueryKey,
	threadOperationsListThreadsQueryKey,
	unifiedThreadOperationsListAllThreadsQueryKey,
	userSettingsOperationsGetUserSettingsQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { indexedDB as fakeIndexedDB } from "fake-indexeddb";
import { createShellQueryClient } from "../shell/query-client";
import { apiFetch } from "./api-fetch";
import { escalate } from "./escalate";
import { OfflineUnavailableError } from "./offline-error";
import {
	installOfflineRuntime,
	OfflineRuntime,
	type OfflineState,
} from "./offline-runtime";
import {
	admitContent,
	BINDING_MIRROR,
	OFFLINE_FORMAT,
	type Partition,
	retainedReadingQuery,
	writeOfflineRecord,
} from "./offline-store";

const partition: Partition = {
	key: "tenant-a",
	generation: "generation-a",
	epoch: "epoch-a",
	format: OFFLINE_FORMAT,
};
const response = (
	body = "mail",
	mime = "text/plain",
	headers: Record<string, string> = {},
) =>
	new Response(body, {
		headers: {
			"content-type": mime,
			"x-remit-partition": partition.key,
			...headers,
		},
	});

test("content admission saves any mail HTML and refuses errors, wrong MIME, tenant, redirects and no-store", () => {
	for (const html of [
		"<p>mail</p>",
		"<p>Your Cloudflare Access login code is 123456</p>",
		'<form action="/signin"><button>Sign in</button></form>',
		'<div id="root"><p>Newsletter</p></div>',
	])
		assert.equal(
			admitContent(
				response(html, "text/html; charset=utf-8"),
				"text/html",
				partition,
			),
			true,
		);
	for (const candidate of [
		new Response("pending", { status: 202 }),
		new Response("error", { status: 500 }),
		response("login", "text/html"),
		response("mail", "text/plain", { "cache-control": "private, no-store" }),
		response("mail", "text/plain", { "x-remit-partition": "other" }),
	])
		assert.equal(admitContent(candidate, "text/plain", partition), false);
	for (const type of ["opaque", "opaqueredirect", "error"]) {
		const candidate = response();
		Object.defineProperty(candidate, "type", { value: type });
		assert.equal(admitContent(candidate, "text/plain", partition), false);
	}
	const redirected = response();
	Object.defineProperty(redirected, "redirected", { value: true });
	assert.equal(admitContent(redirected, "text/plain", partition), false);
});

test("retention admits reading data and excludes configuration, credentials, exports and drafts", () => {
	for (const id of [
		"messageOperationsDescribeMessage",
		"threadDetailOperationsListThreadMessages",
		"unifiedThreadOperationsListAllThreads",
		"mailboxOperationsListMailboxes",
	])
		assert.equal(retainedReadingQuery({ queryKey: [{ _id: id }] }), true);
	for (const id of [
		"configOperationsGetConfig",
		"outboxDetailOperationsGetOutboxMessage",
		"peopleOperationsListPeople",
		"configOperationsExportConfig",
	])
		assert.equal(retainedReadingQuery({ queryKey: [{ _id: id }] }), false);
	assert.equal(
		retainedReadingQuery({
			queryKey: [
				{
					_id: "messageOperationsDescribeMessage",
					headers: { Authorization: "secret" },
				},
			],
		}),
		false,
	);
	assert.equal(retainedReadingQuery({ queryKey: ["auth"] }), false);
});

test("the offline shell runs reading queries offline and refetches them on reconnect; configuration and settings keep the defaults", () => {
	const client = createShellQueryClient(true);
	for (const key of [
		messageOperationsDescribeMessageQueryKey({ path: { messageId: "m" } }),
		threadOperationsListThreadsQueryKey({
			path: { mailboxId: "inbox" },
			query: { order: "desc" },
		}),
		unifiedThreadOperationsListAllThreadsQueryKey(),
	])
		assert.deepEqual(
			{ ...client.getQueryDefaults(key) },
			{ networkMode: "always", refetchOnReconnect: true },
		);
	for (const key of [
		configOperationsGetConfigQueryKey(),
		userSettingsOperationsGetUserSettingsQueryKey(),
	])
		assert.deepEqual({ ...client.getQueryDefaults(key) }, {});
});

globalThis.localStorage = window.localStorage;
const stubOnline = (t: TestContext, onLine: () => boolean) => {
	const online = Object.getOwnPropertyDescriptor(Navigator.prototype, "onLine");
	Object.defineProperty(navigator, "onLine", {
		configurable: true,
		get: onLine,
	});
	t.after(() => {
		delete (navigator as { onLine?: boolean }).onLine;
		if (online) Object.defineProperty(Navigator.prototype, "onLine", online);
	});
};
const countOpens = (t: TestContext) => {
	const opens = { count: 0 };
	const previous = Object.getOwnPropertyDescriptor(globalThis, "indexedDB");
	Object.defineProperty(globalThis, "indexedDB", {
		configurable: true,
		value: {
			open: () => {
				opens.count++;
				throw new Error("indexedDB.open called");
			},
		},
	});
	t.after(() => {
		if (previous) Object.defineProperty(globalThis, "indexedDB", previous);
		else delete (globalThis as { indexedDB?: unknown }).indexedDB;
	});
	return opens;
};
const newRuntime = (t: TestContext) => {
	const runtime = new OfflineRuntime({
		sessionUrl: "/api/session",
		reauthenticate: () => {},
	});
	t.after(() => {
		(runtime as unknown as { channel: BroadcastChannel }).channel.close();
		localStorage.removeItem(BINDING_MIRROR);
	});
	return runtime;
};
type Update = { update(patch: Partial<OfflineState>): void };

test("the binding comes from the localStorage mirror without opening IndexedDB", (t) => {
	const opens = countOpens(t);
	localStorage.setItem(BINDING_MIRROR, JSON.stringify(partition));
	assert.deepEqual(newRuntime(t).state, { verified: false, partition });
	assert.equal(opens.count, 0);
});

test("a malformed or other-format mirror gives no binding", (t) => {
	for (const mirror of [
		"{not json",
		"null",
		JSON.stringify({ ...partition, format: OFFLINE_FORMAT - 1 }),
		JSON.stringify({ ...partition, key: 7 }),
	]) {
		localStorage.setItem(BINDING_MIRROR, mirror);
		assert.equal(newRuntime(t).state.partition, undefined, mirror);
	}
});

test("a verified partition writes the mirror; a clear and a revoke delete it", async (t) => {
	localStorage.removeItem(BINDING_MIRROR);
	const runtime = newRuntime(t);
	const update = (patch: Partial<OfflineState>) =>
		(runtime as unknown as Update).update(patch);
	update({ partition });
	assert.equal(localStorage.getItem(BINDING_MIRROR), null);
	update({ verified: true });
	assert.deepEqual(
		JSON.parse(localStorage.getItem(BINDING_MIRROR) ?? ""),
		partition,
	);
	update({ partition: undefined, verified: false });
	assert.equal(localStorage.getItem(BINDING_MIRROR), null);

	update({ partition, verified: true });
	assert.notEqual(localStorage.getItem(BINDING_MIRROR), null);
	runtime.revoke();
	assert.equal(localStorage.getItem(BINDING_MIRROR), null);
});

test("a reading GET goes out at once during the check; a write awaits it; a 401 adds no second check", async (t) => {
	stubOnline(t, () => true);
	const opens = countOpens(t);
	const runtime = installOfflineRuntime({
		sessionUrl: "/api/session",
		reauthenticate: () => {},
	});
	t.after(() =>
		(runtime as unknown as { channel: BroadcastChannel }).channel.close(),
	);
	runtime.state = { partition, verified: true };
	let checks = 0;
	let settle = (_verdict: boolean) => {};
	const verdict = new Promise<boolean>((resolve) => {
		settle = resolve;
	});
	(runtime as unknown as { verifyNow(): Promise<boolean> }).verifyNow =
		async () => {
			checks++;
			(runtime as unknown as Update).update({ verified: false });
			return verdict;
		};
	escalate({ status: 401 });
	assert.equal(checks, 1);

	const fetched: string[] = [];
	const realFetch = globalThis.fetch;
	globalThis.fetch = async (input) => {
		fetched.push(String(input));
		return new Response("[]", {
			headers: { "x-remit-partition": partition.key },
		});
	};
	t.after(() => {
		globalThis.fetch = realFetch;
	});
	const read = await apiFetch("/api/config");
	assert.equal(read.status, 200);
	assert.deepEqual(fetched, ["/api/config"]);
	assert.equal(await runtime.authorizeNetwork("GET"), partition);

	let wrote = false;
	const write = runtime.authorizeNetwork("PATCH").finally(() => {
		wrote = true;
	});
	escalate({ status: 401 });
	await Promise.resolve();
	assert.equal(wrote, false);
	assert.equal(checks, 1);
	assert.equal(opens.count, 0);

	settle(false);
	await assert.rejects(write, OfflineUnavailableError);
	assert.equal(checks, 1);
});

test("offline, a bound read gets the remembered partition and a write fails, with no check", async (t) => {
	stubOnline(t, () => false);
	const runtime = newRuntime(t);
	let checks = 0;
	runtime.verify = async () => {
		checks++;
		return false;
	};
	runtime.state = { partition, verified: false };
	assert.equal(await runtime.authorizeNetwork("GET"), partition);
	await assert.rejects(
		runtime.authorizeNetwork("write"),
		OfflineUnavailableError,
	);
	assert.equal(checks, 0);
});

const stubFetch = (t: TestContext, respond: () => void = () => {}) => {
	const bindings: (string | null)[] = [];
	const realFetch = globalThis.fetch;
	globalThis.fetch = async (input) => {
		bindings.push(
			input instanceof Request ? input.headers.get("x-remit-binding") : null,
		);
		respond();
		return new Response("[]", {
			headers: { "x-remit-partition": partition.key },
		});
	};
	t.after(() => {
		globalThis.fetch = realFetch;
	});
	return bindings;
};
const installed = (t: TestContext) => {
	const runtime = installOfflineRuntime({
		sessionUrl: "/api/session",
		reauthenticate: () => {},
	});
	t.after(() => {
		(runtime as unknown as { channel: BroadcastChannel }).channel.close();
		localStorage.removeItem(BINDING_MIRROR);
	});
	return runtime;
};

test("startup leaves a stored partition unpublished when no mirror names it", async (t) => {
	Object.defineProperty(globalThis, "indexedDB", {
		configurable: true,
		value: fakeIndexedDB,
	});
	t.after(() => {
		delete (globalThis as { indexedDB?: unknown }).indexedDB;
	});
	await writeOfflineRecord("partition", partition);
	localStorage.removeItem(BINDING_MIRROR);
	const runtime = newRuntime(t);
	runtime.verify = async () => false;
	await runtime.start(new QueryClient());
	assert.equal(runtime.state.partition, undefined);
});

test("a revoked runtime sends nothing and drops an answer that lands after revocation", async (t) => {
	stubOnline(t, () => true);
	const sent = stubFetch(t);
	const revoked = installed(t);
	revoked.state = { partition, verified: true };
	revoked.revoke();
	await assert.rejects(apiFetch("/api/config"), OfflineUnavailableError);
	assert.equal(sent.length, 0);

	const late = installed(t);
	late.state = { partition, verified: true };
	const answered = stubFetch(t, () => late.revoke());
	await assert.rejects(apiFetch("/api/threads"), OfflineUnavailableError);
	assert.equal(answered.length, 1);
});

test("a revoke keeps a mirror that another tab rewrote", (t) => {
	localStorage.setItem(BINDING_MIRROR, JSON.stringify(partition));
	const runtime = newRuntime(t);
	const other = JSON.stringify({ ...partition, key: "tenant-b" });
	localStorage.setItem(BINDING_MIRROR, other);
	runtime.revoke();
	assert.equal(localStorage.getItem(BINDING_MIRROR), other);
});

test("a bound reading GET checks provenance in memory and opens no page IndexedDB", async (t) => {
	const runtime = installed(t);
	Object.defineProperty(navigator, "serviceWorker", {
		configurable: true,
		value: { controller: {} },
	});
	t.after(() => {
		delete (navigator as { serviceWorker?: unknown }).serviceWorker;
	});
	const opens = countOpens(t);
	const sent = stubFetch(t);
	runtime.state = { partition, verified: false };
	const response = await apiFetch(`${location.origin}/api/threads`);
	assert.equal(response.status, 200);
	assert.equal(opens.count, 0);
	const { key, generation, epoch } = partition;
	assert.deepEqual(JSON.parse(sent[0] ?? ""), {
		key,
		generation,
		epoch,
	});
});

test("an image grant that ends while the request waits sends nothing to the proxy", async (t) => {
	const runtime = newRuntime(t);
	runtime.state = { partition, verified: true };
	const grant = new AbortController();
	runtime.commit = async <T>() => undefined as T;
	runtime.authorizeNetwork = async () => {
		grant.abort();
		return partition;
	};
	const sent = stubFetch(t);
	await assert.rejects(
		runtime.externalImage(
			"/api/image-proxy",
			"https://tracking.invalid/pixel",
			grant.signal,
		),
		{ name: "AbortError" },
	);
	assert.equal(sent.length, 0);
});

test("a revocation drops the mail a mounted view shows", async (t) => {
	stubOnline(t, () => true);
	const runtime = newRuntime(t);
	const client = new QueryClient();
	Reflect.set(runtime, "queryClient", client);
	client.setQueryData(["messages", "old-mail"], {
		subject: "Old retained mail",
	});
	const view = new QueryObserver(client, {
		queryKey: ["messages", "old-mail"],
		queryFn: async () => {
			runtime.requireLive();
			return { subject: "refetched" };
		},
		staleTime: Number.POSITIVE_INFINITY,
		retry: false,
	});
	let shown: unknown = view.getCurrentResult().data;
	const unsubscribe = view.subscribe((result) => {
		shown = result.data;
	});
	t.after(unsubscribe);
	assert.deepEqual(shown, { subject: "Old retained mail" });
	runtime.revoke();
	await new Promise((resolve) => setTimeout(resolve, 20));
	assert.equal(shown, undefined);
});
