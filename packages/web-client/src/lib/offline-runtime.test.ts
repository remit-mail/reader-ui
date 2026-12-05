import assert from "node:assert/strict";
import { test } from "node:test";
import {
	configOperationsGetConfigQueryKey,
	messageOperationsDescribeMessageQueryKey,
	threadOperationsListThreadsQueryKey,
	unifiedThreadOperationsListAllThreadsQueryKey,
	userSettingsOperationsGetUserSettingsQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { QueryClient } from "@tanstack/react-query";
import { OfflineUnavailableError } from "./offline-error";
import { OfflineRuntime } from "./offline-runtime";
import {
	admitContent,
	OFFLINE_FORMAT,
	type Partition,
	READING_OPERATIONS,
	retainedReadingQuery,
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

test("reading queries run offline while configuration and settings keep the online default", () => {
	const client = new QueryClient();
	for (const _id of READING_OPERATIONS)
		client.setQueryDefaults([{ _id }], { networkMode: "always" });
	for (const key of [
		messageOperationsDescribeMessageQueryKey({ path: { messageId: "m" } }),
		threadOperationsListThreadsQueryKey({
			path: { mailboxId: "inbox" },
			query: { order: "desc" },
		}),
		unifiedThreadOperationsListAllThreadsQueryKey(),
	])
		assert.equal(client.getQueryDefaults(key).networkMode, "always");
	for (const key of [
		configOperationsGetConfigQueryKey(),
		userSettingsOperationsGetUserSettingsQueryKey(),
	])
		assert.equal(client.getQueryDefaults(key).networkMode, undefined);
});

test("a bound read gets the remembered partition while unverified; a write still fails", async (t) => {
	const online = Object.getOwnPropertyDescriptor(Navigator.prototype, "onLine");
	let onLine = false;
	Object.defineProperty(navigator, "onLine", {
		configurable: true,
		get: () => onLine,
	});
	const runtime = new OfflineRuntime({
		sessionUrl: "/api/session",
		reauthenticate: () => {},
	});
	t.after(() => {
		delete (navigator as { onLine?: boolean }).onLine;
		if (online) Object.defineProperty(Navigator.prototype, "onLine", online);
		(runtime as unknown as { channel: BroadcastChannel }).channel.close();
	});
	let checks = 0;
	runtime.verify = async () => {
		checks++;
		return false;
	};
	runtime.state = { partition, verified: false };

	assert.equal(await runtime.authorizeNetwork("GET", false), partition);
	await assert.rejects(
		runtime.authorizeNetwork("write"),
		OfflineUnavailableError,
	);
	assert.equal(checks, 0);

	onLine = true;
	assert.equal(await runtime.authorizeNetwork("GET", false), partition);
	assert.equal(checks, 1);
	await assert.rejects(
		runtime.authorizeNetwork("write"),
		OfflineUnavailableError,
	);
});
