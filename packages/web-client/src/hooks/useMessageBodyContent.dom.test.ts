import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	messageOperationsDescribeMessageOptions,
	messageOperationsDescribeMessageQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapMessageBody } from "@remit/api-http-client/types.gen.ts";
import { onlineManager, useQuery } from "@tanstack/react-query";
import { indexedDB } from "fake-indexeddb";
import { act, createElement } from "react";
import { installOfflineRuntime } from "../lib/offline-runtime";
import { createDomHarness } from "../test-support/dom";
import { mockFetch } from "../test-support/http";
import { useMessageBodyContent } from "./useMessageBodyContent";

it("renews an expired body link through describe and reads the same part from the cache", async () => {
	const harness = createDomHarness();
	const part = {
		bodyPartId: "part-1",
		partPath: "1",
		mediaType: "TEXT",
		mediaSubtype: "PLAIN",
		contentUrl: "/content/old",
		isMultipart: false,
		sizeOctets: 10,
	};
	const message = { messageId: "message-1", bodyParts: [part] };
	const options = { path: { messageId: message.messageId } };
	harness.queryClient.setQueryData(
		messageOperationsDescribeMessageQueryKey(options),
		message,
	);
	const http = mockFetch(({ path }) => {
		if (path.endsWith("/message-1"))
			return {
				...message,
				bodyParts: [{ ...part, contentUrl: "/content/new" }],
			};
		if (path === "/content/old")
			return new Response("expired", {
				status: 403,
				headers: { "x-remit-403-reason": "expired" },
			});
		if (path === "/content/new") return new Response("renewed mail body");
		throw new Error(`Unexpected request: ${path}`);
	});
	function Body() {
		const { data } = useQuery({
			...messageOperationsDescribeMessageOptions(options),
			staleTime: Infinity,
		});
		const { data: content, error } = useMessageBodyContent({
			messageId: message.messageId,
			bodyParts: data?.bodyParts,
		});
		return createElement("p", null, error ? String(error) : content?.body);
	}
	try {
		harness.renderApp(createElement(Body));
		await harness.waitFor(() => harness.text().includes("renewed mail body"));
		const paths = http.calls.map((call) => call.path);
		assert.equal(paths[0], "/content/old");
		assert.ok(
			paths.indexOf("/api/messages/message-1") < paths.indexOf("/content/new"),
		);
		assert.equal(paths.filter((path) => path === "/content/old").length, 1);
	} finally {
		harness.close();
		http.restore();
	}
});

it("asks again for a text that isn't kept once the connection is back, with offline mail on", async (t) => {
	Object.assign(globalThis, { indexedDB });
	installOfflineRuntime({ sessionUrl: "/api/session" });
	const harness = createDomHarness();
	const http = mockFetch(() =>
		onlineManager.isOnline()
			? new Response("the text")
			: Promise.reject(new TypeError("Failed to fetch")),
	);
	t.after(() => {
		onlineManager.setOnline(true);
		harness.close();
		http.restore();
		installOfflineRuntime();
	});
	const bodyParts = [
		{
			partPath: "1",
			mediaType: "TEXT",
			mediaSubtype: "PLAIN",
			contentUrl: "/content/1",
			isMultipart: false,
		},
	];
	function Body() {
		const { data, isOffline } = useMessageBodyContent({
			messageId: "message-1",
			bodyParts,
		});
		return createElement("p", null, isOffline ? "offline" : data?.body);
	}
	onlineManager.setOnline(false);
	harness.renderApp(createElement(Body));
	await harness.waitFor(() => harness.text() === "offline");

	act(() => onlineManager.setOnline(true));
	await harness.waitFor(() => harness.text() === "the text");
});

describe("the text that comes with the description", () => {
	const messageId = "message-1";
	const options = { path: { messageId } };
	const describeKey = messageOperationsDescribeMessageQueryKey(options);
	const described = (
		body?: RemitImapMessageBody,
		contentUrl = "/content/1.1",
	) => ({
		message: { messageId },
		bodyParts: [
			{
				bodyPartId: "part-1",
				partPath: "1.1",
				mediaType: "TEXT",
				mediaSubtype: "PLAIN",
				contentUrl,
				isMultipart: false,
				sizeOctets: 10,
			},
		],
		...(body && { body }),
	});
	const ready: RemitImapMessageBody = {
		state: "Ready",
		partPath: "1.1",
		content: "described text",
	};
	function Body() {
		const { data } = useQuery({
			...messageOperationsDescribeMessageOptions(options),
			staleTime: Infinity,
		});
		const { data: content, isLoading } = useMessageBodyContent({
			messageId,
			bodyParts: data?.bodyParts,
		});
		return createElement("p", null, isLoading ? "loading" : content?.body);
	}

	it("shows on the first render without a request, and outlives a description that leaves it out", async () => {
		const harness = createDomHarness();
		const http = mockFetch();
		harness.queryClient.setQueryData(describeKey, described(ready));
		try {
			harness.renderApp(createElement(Body));
			assert.equal(harness.text(), "described text");
			harness.queryClient.setQueryData(
				describeKey,
				described(undefined, "/content/1.1?sig=renewed"),
			);
			await harness.flush();
			assert.equal(harness.text(), "described text");
			assert.deepEqual(
				http.calls.map((call) => call.path),
				[],
			);
		} finally {
			harness.close();
			http.restore();
		}
	});

	it("shows the text of a newer description over the one it had", async () => {
		const harness = createDomHarness();
		const http = mockFetch();
		harness.queryClient.setQueryData(describeKey, described(ready));
		try {
			harness.renderApp(createElement(Body));
			harness.queryClient.setQueryData(
				describeKey,
				described({ ...ready, content: "newer text" }),
			);
			await harness.waitFor(() => harness.text() === "newer text");
			assert.equal(http.calls.length, 0);
		} finally {
			harness.close();
			http.restore();
		}
	});

	const others: [string, RemitImapMessageBody | undefined][] = [
		["no body", undefined],
		["None", { state: "None" }],
		["Pending", { state: "Pending", partPath: "1.1" }],
		["the text of another part", { ...ready, partPath: "1.2" }],
	];
	for (const [name, body] of others) {
		it(`asks the content URL when the description has ${name}`, async () => {
			const harness = createDomHarness();
			const http = mockFetch(() => new Response("fetched text"));
			harness.queryClient.setQueryData(describeKey, described(body));
			try {
				harness.renderApp(createElement(Body));
				await harness.waitFor(() => harness.text() === "fetched text");
				assert.deepEqual(
					http.calls.map((call) => call.path),
					["/content/1.1"],
				);
			} finally {
				harness.close();
				http.restore();
			}
		});
	}

	it("loads a failed text from a renewed URL, and then keeps it", async () => {
		const harness = createDomHarness();
		const http = mockFetch(({ path }) =>
			path === "/content/renewed"
				? new Response("fetched text")
				: new Response(null, { status: 404 }),
		);
		harness.queryClient.setQueryData(describeKey, described());
		try {
			harness.renderApp(createElement(Body));
			await harness.waitFor(() => harness.text() === "");
			harness.queryClient.setQueryData(
				describeKey,
				described(undefined, "/content/renewed"),
			);
			await harness.waitFor(() => harness.text() === "fetched text");
			harness.queryClient.setQueryData(
				describeKey,
				described(undefined, "/content/renewed-again"),
			);
			await harness.flush();
			assert.equal(harness.text(), "fetched text");
			assert.deepEqual(
				http.calls.map((call) => call.path),
				["/content/1.1", "/content/renewed"],
			);
		} finally {
			harness.close();
			http.restore();
		}
	});

	it("ends the wait for a text that is not stored yet once a description brings it", async () => {
		const harness = createDomHarness();
		const http = mockFetch(({ path }) =>
			path.startsWith("/content/")
				? new Response(null, { status: 202, headers: { "Retry-After": "1" } })
				: described(ready),
		);
		harness.queryClient.setQueryData(
			describeKey,
			described({ state: "Pending", partPath: "1.1" }),
		);
		try {
			harness.renderApp(createElement(Body));
			await harness.waitFor(() => harness.text() === "described text");
			await harness.flush();
			assert.deepEqual(
				http.calls.map((call) => call.path),
				["/content/1.1", "/messages/message-1"],
			);
		} finally {
			harness.close();
			http.restore();
		}
	});
});
