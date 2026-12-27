import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { type HttpMock, httpError, mockFetch } from "../test-support/http";
import { outboxListOptions } from "./useOutboxList";
import "../lib/client";

const mail = (outboxMessageId: string, status: string) => ({
	outboxMessageId,
	status,
});
const searchOf = (url: string) => new URL(url, "http://localhost").searchParams;

let http: HttpMock;
afterEach(() => http.restore());

/** Gives two pages, and what was asked for each. */
const read = async (refusal?: Response) => {
	http = mockFetch(({ url }) => {
		const search = searchOf(url);
		if (refusal && search.has("status")) return refusal.clone();
		return search.has("continuationToken")
			? { items: [mail("second", "failed")] }
			: { items: [mail("first", "draft")], continuationToken: "next" };
	});
	const { items } = await new QueryClient().fetchQuery(outboxListOptions());
	return items.map(({ outboxMessageId }) => outboxMessageId);
};
const asked = () =>
	http.calls.map(({ url }) => searchOf(url).getAll("status").sort());

const NOT_SENT = ["blocked", "draft", "failed", "queued", "sending", "unfiled"];

test("asks for every status except sent, on each page", async () => {
	assert.deepEqual(await read(), ["first", "second"]);
	assert.deepEqual(asked(), [NOT_SENT, NOT_SENT]);
});

test("reads the whole list on an older server, which refuses a status", async () => {
	assert.deepEqual(await read(httpError(400)), ["first", "second"]);
	assert.deepEqual(asked(), [NOT_SENT, [], []]);
});

test("asks for no sent mail after another failure", async () => {
	await assert.rejects(read(httpError(503)));
	assert.deepEqual(asked(), [NOT_SENT]);
});
