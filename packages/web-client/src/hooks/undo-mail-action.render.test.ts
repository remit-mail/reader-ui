import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import { configOperationsGetConfigQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { createElement } from "react";
import { useBulkRun } from "../components/mail/BulkRunProvider";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import { makeAccount, makeThreadMessage } from "../test-support/fixtures";
import { type HttpMock, mockFetch } from "../test-support/http";
import { useDeleteMessages } from "./useDeleteMessages";
import { useMoveMessages } from "./useMoveMessages";

let dom: DomHarness | undefined;
let http: HttpMock | undefined;
afterEach(() => {
	dom?.close();
	http?.restore();
});

const messages = [
	makeThreadMessage({ messageId: "m1", mailboxId: "inbox" }),
	makeThreadMessage({ messageId: "m2", mailboxId: "archive" }),
];
const Delete = () => {
	const { deleteMessages } = useDeleteMessages({ mailboxId: "inbox" });
	return createElement(
		"button",
		{
			type: "button",
			onClick: () =>
				deleteMessages(
					messages.map((message) => ({
						id: message.messageId,
						mailboxId: message.mailboxId,
						accountId: "acc-1",
					})),
				),
		},
		"Delete",
	);
};

it("Undo returns each trashed message to its original folder", async () => {
	http = mockFetch(() => ({ successCount: 2, failureCount: 0 }));
	dom = createDomHarness();
	dom.queryClient.setQueryData(configOperationsGetConfigQueryKey(), {
		accounts: [
			makeAccount({
				accountId: "acc-1",
				folderAppointments: [
					{ role: "Trash", mailboxId: "trash", source: "Appointed" },
				],
			}),
		],
	});
	dom.renderApp(createElement(Delete));
	dom.click(dom.byText("button", "Delete"));
	await dom.waitFor(() => dom?.text().includes("Undo") === true);
	dom.click(dom.byText("button", "Undo"));
	await dom.waitFor(() => http?.to("/messages/move").length === 2);
	assert.deepEqual(
		http.to("/messages/move").map((call) => call.body),
		[
			{ messageIds: ["m1"], destinationMailboxId: "inbox" },
			{ messageIds: ["m2"], destinationMailboxId: "archive" },
		],
	);
});

it("offers a retry after a later folder fails and retries only unfinished folders", async () => {
	let archiveAttempts = 0;
	http = mockFetch((call) => {
		if (
			call.path.endsWith("/messages/move") &&
			call.body?.destinationMailboxId === "archive" &&
			++archiveAttempts === 1
		)
			return new Response(
				JSON.stringify({ message: "Archive temporarily unavailable" }),
				{ status: 500, headers: { "Content-Type": "application/json" } },
			);
		return { successCount: 1, failureCount: 0 };
	});
	dom = createDomHarness();
	dom.queryClient.setQueryData(configOperationsGetConfigQueryKey(), {
		accounts: [
			makeAccount({
				accountId: "acc-1",
				folderAppointments: [
					{ role: "Trash", mailboxId: "trash", source: "Appointed" },
				],
			}),
		],
	});
	dom.renderApp(createElement(Delete));
	dom.click(dom.byText("button", "Delete"));
	await dom.waitFor(() => dom?.text().includes("Undo") === true);
	dom.click(dom.byText("button", "Undo"));
	await dom.waitFor(
		() => dom?.text().includes("Archive temporarily unavailable") === true,
	);
	dom.click(dom.byText("button", "Try again"));
	await dom.waitFor(() => http?.to("/messages/move").length === 3);
	await dom.waitFor(
		() =>
			!dom?.queryAll("button").some((button) => button.textContent === "Undo"),
	);
	assert.deepEqual(
		http.to("/messages/move").map((call) => call.body?.destinationMailboxId),
		["inbox", "archive", "archive"],
	);
});

const CONFIG = {
	accounts: [
		makeAccount({
			accountId: "acc-1",
			folderAppointments: [
				{ role: "Trash", mailboxId: "trash", source: "Appointed" },
				{ role: "Archive", mailboxId: "archive", source: "Appointed" },
			],
		}),
	],
};

type Verbs = {
	move: ReturnType<typeof useMoveMessages>["moveMessages"];
	erase: () => void;
	run: ReturnType<typeof useBulkRun>["start"];
};

const mountVerbs = (respond: Parameters<typeof mockFetch>[0]): Verbs => {
	const verbs: Partial<Verbs> = {};
	const Probe = () => {
		verbs.move = useMoveMessages({ mailboxId: "inbox" }).moveMessages;
		const { deleteMessages } = useDeleteMessages({ mailboxId: "trash" });
		verbs.erase = () =>
			deleteMessages(
				[{ id: "t1", mailboxId: "trash", accountId: "acc-1" }],
				true,
			);
		verbs.run = useBulkRun().start;
		return null;
	};
	http = mockFetch(respond);
	dom = createDomHarness();
	dom.queryClient.setQueryData(configOperationsGetConfigQueryKey(), CONFIG);
	dom.renderApp(createElement(Probe));
	return verbs as Verbs;
};

const undoButtons = () =>
	dom?.queryAll("button").filter((button) => button.textContent === "Undo") ??
	[];

const moves = () =>
	http
		?.to("/messages/move")
		.map((call) => [call.body?.messageIds, call.body?.destinationMailboxId]);

const accepted = { successCount: 1, failureCount: 0 };

it("Undo after a move puts each message back in the folder it left", async () => {
	const verbs = mountVerbs(() => accepted);
	verbs.move(
		[
			{ id: "m1", mailboxId: "inbox" },
			{ id: "m2", mailboxId: "sent" },
			{ id: "m3", mailboxId: "archive" },
		],
		"archive",
	);
	await dom?.waitFor(() => undoButtons().length === 1);
	assert.match(dom?.text() ?? "", /Archived/);
	dom?.click(undoButtons()[0]);
	await dom?.waitFor(() => moves()?.length === 3);
	assert.deepEqual(moves()?.slice(1), [
		[["m1"], "inbox"],
		[["m2"], "sent"],
	]);
	await dom?.waitFor(() => !dom?.text().includes("Undoing"));
	assert.equal(undoButtons().length, 0);
});

it("a slower, older move does not take the notice from the last action", async () => {
	let settleFirst: (answer: unknown) => void = () => {};
	const verbs = mountVerbs((call) =>
		(call.body?.messageIds as string[])[0] === "m1"
			? new Promise((resolve) => {
					settleFirst = resolve;
				})
			: accepted,
	);
	verbs.move([{ id: "m1", mailboxId: "inbox" }], "archive");
	await dom?.waitFor(() => moves()?.length === 1);
	verbs.move([{ id: "m2", mailboxId: "inbox" }], "trash");
	await dom?.waitFor(() => undoButtons().length === 1);
	settleFirst(accepted);
	await dom?.flush();
	await dom?.wait(20);
	assert.equal(undoButtons().length, 1);
	assert.match(dom?.text() ?? "", /Moved to Trash/);
});

it("erasing from Trash takes the last undo down and offers none", async () => {
	const verbs = mountVerbs(() => accepted);
	verbs.move([{ id: "m1", mailboxId: "inbox" }], "archive");
	await dom?.waitFor(() => undoButtons().length === 1);
	verbs.erase();
	await dom?.waitFor(() => http?.to("/messages/delete").length === 1);
	await dom?.flush();
	await dom?.wait(20);
	assert.equal(undoButtons().length, 0);
});

const matching = (action: Parameters<Verbs["run"]>[0]["action"]) => ({
	action,
	mailboxId: "inbox",
	matched: 2,
	source: {
		kind: "predicate" as const,
		fetchPage: async () => ({ ids: ["m1", "m2"] }),
	},
});

it("Undo covers mail moved by its search, and not mail erased by it", async () => {
	const verbs = mountVerbs(() => accepted);
	await verbs.run(matching({ kind: "delete" }));
	await dom?.waitFor(() => undoButtons().length === 1);
	dom?.click(undoButtons()[0]);
	await dom?.waitFor(() => moves()?.length === 1);
	assert.deepEqual(moves(), [[["m1", "m2"], "inbox"]]);
	await verbs.run(matching({ kind: "delete", erasedFrom: "inbox" }));
	await dom?.flush();
	assert.equal(undoButtons().length, 0);
});

it("an undo that comes too soon says so and can be tried again", async () => {
	let undos = 0;
	const verbs = mountVerbs((call) => {
		if (call.body?.destinationMailboxId !== "inbox" || ++undos > 1)
			return accepted;
		return new Response(
			JSON.stringify({
				status: 409,
				message: "Message m1 is still moving",
				code: "message_placement_unsettled",
				details: { reason: "in_flight", messageId: "m1" },
			}),
			{ status: 409, headers: { "content-type": "application/json" } },
		);
	});
	verbs.move([{ id: "m1", mailboxId: "inbox" }], "archive");
	await dom?.waitFor(() => undoButtons().length === 1);
	dom?.click(undoButtons()[0]);
	await dom?.waitFor(
		() => dom?.text().includes("Couldn't move this message yet") === true,
	);
	dom?.click(dom.byText("button", "Try again"));
	await dom?.waitFor(() => moves()?.length === 3);
	assert.deepEqual(moves()?.at(-1), [["m1"], "inbox"]);
	await dom?.waitFor(() => !dom?.text().includes("Undoing"));
});
