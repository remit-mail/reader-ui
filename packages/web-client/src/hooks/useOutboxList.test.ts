import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { mockFetch } from "../test-support/http";
import { outboxListOptions } from "./useOutboxList";
import "../lib/client";

const NOT_SENT = ["blocked", "draft", "failed", "queued", "sending", "unfiled"];

test("asks for every status except sent, on each page", async () => {
	const asked: string[][] = [];
	const http = mockFetch(({ url }) => {
		const search = new URL(url, "http://localhost").searchParams;
		asked.push(search.getAll("status").sort());
		return search.has("continuationToken")
			? { items: [{ outboxMessageId: "second" }] }
			: { items: [{ outboxMessageId: "first" }], continuationToken: "next" };
	});
	const { items } = await new QueryClient().fetchQuery(outboxListOptions());
	http.restore();

	assert.deepEqual(
		items.map(({ outboxMessageId }) => outboxMessageId),
		["first", "second"],
	);
	assert.deepEqual(asked, [NOT_SENT, NOT_SENT]);
});
