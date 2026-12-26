import assert from "node:assert/strict";
import { it } from "node:test";
import { createElement } from "react";
import { conversationOptions } from "../lib/conversation";
import { createDomHarness } from "../test-support/dom";
import { makeThreadMessage } from "../test-support/fixtures";
import { mockFetch } from "../test-support/http";
import { useOnConversation, useWaitingFiling } from "./useOnConversation";

const row = (threadId: string) =>
	makeThreadMessage({ threadId, messageId: `mail-of-${threadId}` });

it("a waiting action belongs to its own conversation, and is forgotten once it ran", async (t) => {
	const held = Promise.withResolvers<void>();
	const http = mockFetch(async ({ url }) => {
		if (!url.includes("continuationToken"))
			return { items: [row("one")], continuationToken: "older" };
		await held.promise;
		return { items: [] };
	});
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
	});
	await dom.queryClient.prefetchInfiniteQuery(conversationOptions("one"));
	const acted: string[] = [];
	const Trash = ({ threadId }: { threadId: string }) => {
		const onConversation = useOnConversation();
		return createElement(
			"button",
			{
				type: "button",
				onClick: () =>
					void onConversation(row(threadId), "delete", "Couldn't", (mails) => {
						acted.push(...mails.map(({ messageId }) => messageId));
					}),
			},
			useWaitingFiling(threadId) ?? "ready",
		);
	};
	const shown = () => dom.query("button")?.textContent;

	dom.renderApp(createElement(Trash, { threadId: "one" }));
	dom.click(dom.byText("button", "ready"));
	await dom.wait(5);
	assert.equal(shown(), "delete");
	// Nothing else happens on this page, so only the other conversation can tell.
	dom.renderApp(createElement(Trash, { threadId: "two" }));
	assert.equal(shown(), "ready");
	dom.renderApp(createElement(Trash, { threadId: "one" }));
	assert.equal(shown(), "delete");

	held.resolve();
	await dom.waitFor(() => acted.length > 0, "the action");
	await dom.wait(5);
	assert.deepEqual(acted, ["mail-of-one"]);
	assert.equal(shown(), "ready");
	assert.equal(dom.queryClient.getMutationCache().getAll().length, 0);
});
