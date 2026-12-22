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
import { OFFLINE_ERROR_EVENT } from "./offline-error";
import { OfflineRuntime } from "./offline-runtime";
import {
	admitContent,
	OFFLINE_FORMAT,
	type Partition,
	retainedReadingQuery,
	writeOfflineRecords,
} from "./offline-store";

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

test("a mail part opens while its save is still running, and a failed save reports", async () => {
	Object.defineProperty(navigator, "locks", { value: locks });
	let failPut!: (error: Error) => void;
	const putStarted = new Promise<void>((started) => {
		const put = () => {
			started();
			return new Promise<void>((_, reject) => {
				failPut = reject;
			});
		};
		Object.assign(globalThis, {
			indexedDB,
			caches: { open: async () => ({ put }) },
		});
	});
	await writeOfflineRecords({ partition });
	const runtime = new OfflineRuntime({ sessionUrl: "/api/session" });
	const reported = new Promise((resolve) =>
		window.addEventListener(OFFLINE_ERROR_EVENT, resolve, { once: true }),
	);

	const opened = await runtime.content(
		"/content/mail/text",
		"text/plain",
		async () => response(),
	);
	assert.equal(await opened.text(), "mail");

	await putStarted;
	const failure = new DOMException(
		"Cache quota exceeded",
		"QuotaExceededError",
	);
	failPut(failure);
	assert.equal(((await reported) as CustomEvent).detail, failure);
});
