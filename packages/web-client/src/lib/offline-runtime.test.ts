import assert from "node:assert/strict";
import { test } from "node:test";
import { locks } from "node:worker_threads";
import {
	configOperationsGetConfigQueryKey,
	messageOperationsDescribeMessageQueryKey,
	threadOperationsListThreadsQueryKey,
	unifiedThreadOperationsListAllThreadsQueryKey,
	userSettingsOperationsGetUserSettingsQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { indexedDB } from "fake-indexeddb";
import { createShellQueryClient } from "../shell/query-client";
import { installOfflineRuntime } from "./offline-runtime";
import {
	admitContent,
	OFFLINE_FORMAT,
	type Partition,
	SAVE_FAILED,
	writeOfflineRecords,
} from "./offline-store";
import { canUpdate } from "./pwa-update";

const partition: Partition = {
	key: "tenant-a",
	generation: "generation-a",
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

test("clearing the runtime detaches the worker at once, and a started write blocks an update until it settles", async (t) => {
	const worker = new EventTarget();
	Object.defineProperties(navigator, {
		serviceWorker: { value: worker, configurable: true },
		locks: { value: locks },
		storage: {
			value: {
				persist: async () => true,
				estimate: async () => ({ usage: 0 }),
			},
		},
	});
	t.after(() => Reflect.deleteProperty(navigator, "serviceWorker"));
	Object.assign(globalThis, { indexedDB });
	await writeOfflineRecords({ partition });
	const saveFailed = () =>
		worker.dispatchEvent(
			new MessageEvent("message", { data: { type: SAVE_FAILED } }),
		);
	const reports: unknown[] = [];
	const runtime = installOfflineRuntime({ sessionUrl: "/api/session" })!;
	runtime.attachReporter((error) => reports.push(error));
	let finish!: (value: string) => void;
	let write!: Promise<string>;
	await new Promise<void>((started) => {
		write = runtime.write(partition, () => {
			started();
			return new Promise((resolve) => {
				finish = resolve;
			});
		});
	});
	saveFailed();
	assert.equal(reports.length, 1);

	installOfflineRuntime();
	saveFailed();
	assert.equal(reports.length, 1);
	assert.equal(canUpdate(), false);

	finish("saved");
	assert.equal(await write, "saved");
	assert.equal(canUpdate(), true);
});
