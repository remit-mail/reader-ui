import assert from "node:assert/strict";
import { it } from "node:test";
import { threadOperationsListThreadsOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapRescanResult } from "@remit/api-http-client/types.gen.ts";
import { useQuery } from "@tanstack/react-query";
import { createElement } from "react";
import { createDomHarness } from "../../test-support/dom";
import { makeThreadMessage } from "../../test-support/fixtures";
import { CheckAgainProvider, useCheckAgain } from "./CheckAgainProvider";

it("moves the messages it checks and says nothing when all went well", async (t) => {
	const dom = createDomHarness();
	t.after(() => dom.close());
	const requests: Request[] = [];
	t.mock.method(globalThis, "fetch", async (request: Request) => {
		requests.push(request);
		return Response.json({
			successful: [
				{
					messageId: "message",
					verdict: { state: "ScreenedOut", screen: { rule: "Newsletter" } },
					labels: [],
					moved: true,
				},
			],
			failed: [],
		} satisfies RemitImapRescanResult);
	});
	function Trigger() {
		const checkAgain = useCheckAgain();
		return createElement(
			"button",
			{
				type: "button",
				onClick: () =>
					checkAgain?.checkAgain(
						[
							{
								messageId: "message",
								accountId: "account",
								mailboxId: "junk",
								threadId: undefined,
								subject: "Newsletter",
							},
						],
						{ panel: true },
					),
			},
			"Check again",
		);
	}
	dom.renderApp(
		createElement(CheckAgainProvider, null, createElement(Trigger)),
	);
	dom.click(dom.byText("button", "Check again"));
	await dom.waitFor(() => requests.length === 1);
	await dom.flush();
	assert.equal(dom.text(), "Check again");
	assert.equal(requests.length, 1);
	const request = requests[0];
	assert.ok(request);
	assert.equal(
		new URL(request.url).pathname,
		"/accounts/account/messages/rescan",
	);
	assert.deepEqual(await request.json(), {
		messageIds: ["message"],
		move: true,
	});
});

it("names what a run could not check in one banner and tries only that again", async (t) => {
	const dom = createDomHarness();
	t.after(() => dom.close());
	const asked: string[][] = [];
	t.mock.method(globalThis, "fetch", async (request: Request) => {
		const { messageIds } = await request.json();
		asked.push(messageIds);
		return Response.json({
			successful: [],
			failed:
				asked.length > 1
					? []
					: [
							{ messageId: "busy", code: "NotSettled", retryable: true },
							{ messageId: "gone", code: "NotFound", retryable: false },
						],
		});
	});
	function Trigger() {
		const checkAgain = useCheckAgain();
		return createElement(
			"button",
			{
				type: "button",
				onClick: () =>
					checkAgain?.checkAgain(
						["busy", "gone", "fine"].map((messageId) => ({
							messageId,
							accountId: "account",
							mailboxId: "junk",
							threadId: undefined,
							subject: `Subject ${messageId}`,
						})),
						{ panel: true },
					),
			},
			"Check again",
		);
	}
	dom.renderApp(
		createElement(CheckAgainProvider, null, createElement(Trigger)),
	);
	dom.click(dom.byText("button", "Check again"));
	await dom.waitFor(() => dom.text().includes("Couldn't check 2 of 3"));
	assert.equal(dom.queryAll('[role="alert"]').length, 1);
	assert.match(dom.text(), /Subject busy/);
	assert.match(dom.text(), /Subject gone/);
	dom.click(dom.byText("button", "Try again"));
	await dom.waitFor(() => asked.length === 2);
	assert.deepEqual(asked[1], ["busy"]);
});

it("checks only what is left after a call that broke off, and shows what already moved", async (t) => {
	const dom = createDomHarness();
	t.after(() => dom.close());
	const ids = Array.from({ length: 12 }, (_, index) => `m${index}`);
	const inJunk = new Set(ids);
	const asked: string[][] = [];
	t.mock.method(globalThis, "fetch", async (request: Request) => {
		if (request.method === "GET")
			return Response.json({
				items: [...inJunk].map((messageId) => makeThreadMessage({ messageId })),
			});
		const { messageIds }: { messageIds: string[] } = await request.json();
		asked.push(messageIds);
		if (asked.length === 2)
			return Response.json({ message: "boom" }, { status: 500 });
		const moved = messageIds.filter((id) => asked.length > 1 || id !== "m3");
		for (const id of moved) inJunk.delete(id);
		return Response.json({
			successful: moved.map((messageId) => ({
				messageId,
				verdict: { state: "ScreenedOut", screen: { rule: "Newsletter" } },
				labels: [],
				moved: true,
			})),
			failed: messageIds
				.filter((id) => !moved.includes(id))
				.map((messageId) => ({
					messageId,
					code: "NotSettled",
					retryable: true,
				})),
		} satisfies RemitImapRescanResult);
	});
	function Junk() {
		const { data } = useQuery(
			threadOperationsListThreadsOptions({ path: { mailboxId: "junk" } }),
		);
		return createElement(
			"output",
			null,
			data?.items.map(({ messageId }) => messageId).join(" "),
		);
	}
	const listed = () => dom.query("output")?.textContent;
	function Trigger() {
		const checkAgain = useCheckAgain();
		return createElement(
			"button",
			{
				type: "button",
				onClick: () =>
					checkAgain?.checkAgain(
						ids.map((messageId) => ({
							messageId,
							accountId: "account",
							mailboxId: "junk",
							threadId: undefined,
							subject: messageId,
						})),
						{ panel: true },
					),
			},
			"Check again",
		);
	}
	dom.renderApp(
		createElement(
			CheckAgainProvider,
			null,
			createElement(Trigger),
			createElement(Junk),
		),
	);
	await dom.waitFor(() => listed() === ids.join(" "));
	dom.click(dom.byText("button", "Check again"));
	await dom.waitFor(() => dom.text().includes("Couldn't check 2 of 12"));
	await dom.waitFor(() => listed() === "m3 m10 m11");
	dom.click(dom.byText("button", "Try again"));
	await dom.waitFor(() => asked.length === 3);
	assert.deepEqual(asked[2], ["m10", "m11"]);
	await dom.waitFor(() => dom.text().includes("Couldn't check 1 of 12"));
	dom.click(dom.byText("button", "Try again"));
	await dom.waitFor(() => asked.length === 4);
	assert.deepEqual(asked[3], ["m3"]);
});
