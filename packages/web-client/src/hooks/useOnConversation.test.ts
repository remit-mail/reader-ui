import assert from "node:assert/strict";
import { it } from "node:test";
import { createElement } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { conversationOptions } from "../lib/conversation";
import { createDomHarness } from "../test-support/dom";
import { makeThreadMessage } from "../test-support/fixtures";
import { httpError, mockFetch } from "../test-support/http";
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

it("a delete doesn't wait for the folders, which its mail may not need", async (t) => {
	const http = mockFetch(({ path }) =>
		path === "/sidebar" ? new Promise(() => {}) : { items: [row("one")] },
	);
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
	});
	await dom.queryClient.prefetchInfiniteQuery(conversationOptions("one"));
	let acted = 0;
	const Trash = () => {
		const onConversation = useOnConversation();
		return createElement("button", {
			type: "button",
			onClick: () =>
				void onConversation(row("one"), "delete", "Couldn't", () => {
					acted++;
				}),
		});
	};

	dom.renderApp(createElement(Trash));
	dom.click(dom.query("button") as HTMLElement);
	await dom.wait(5);

	assert.equal(acted, 1);
	assert.equal(http.to("/sidebar").length, 0);
});

it("an error about marking a conversation as read stays until all of it is read", async (t) => {
	const http = mockFetch(({ url }) =>
		url.includes("continuationToken")
			? httpError(503)
			: { items: [row("one")], continuationToken: "older" },
	);
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
	});
	await dom.queryClient.prefetchInfiniteQuery(conversationOptions("one"));
	const Read = () => {
		const onConversation = useOnConversation();
		const { errors, solved } = useErrorBanners();
		const press = (label: string, onClick: () => void) =>
			createElement("button", { type: "button", onClick }, label);
		return createElement(
			"div",
			null,
			press("all", () => {
				void onConversation(row("one"), "read", "Couldn't", () => {});
			}),
			press("open mail", () => solved("read", ["mail-of-one"])),
			press("whole conversation", () =>
				solved("read", ["mail-of-one", "older-mail", "one"]),
			),
			createElement("output", null, errors.length),
		);
	};
	const shown = () => dom.query("output")?.textContent;

	dom.renderApp(createElement(Read));
	dom.click(dom.byText("button", "all"));
	await dom.waitFor(() => shown() === "1", "the error");

	dom.click(dom.byText("button", "open mail"));
	assert.equal(shown(), "1");
	dom.click(dom.byText("button", "whole conversation"));
	assert.equal(shown(), "0");
});
