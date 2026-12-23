import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import { configOperationsGetConfigQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { act, createElement } from "react";
import { DEFAULT_VIEWPORT, setViewport } from "../../test-support/dom-env.mjs";
import { useBulkRun } from "../components/mail/BulkRunProvider";
import { sidebarOptions } from "../lib/sidebar";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import {
	makeAccount,
	makeMailbox,
	makeThreadMessage,
} from "../test-support/fixtures";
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
			{
				messageIds: ["m1"],
				destinationMailboxId: "inbox",
				expectedMailboxId: "trash",
			},
			{
				messageIds: ["m2"],
				destinationMailboxId: "archive",
				expectedMailboxId: "trash",
			},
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
	offer: ReturnType<typeof useBulkRun>["offerUndo"];
};

const mountVerbs = (
	respond: Parameters<typeof mockFetch>[0],
	options?: Parameters<typeof createDomHarness>[0],
): Verbs => {
	const verbs: Partial<Verbs> = {};
	const Probe = () => {
		verbs.move = useMoveMessages({ mailboxId: "inbox" }).moveMessages;
		const { deleteMessages } = useDeleteMessages({ mailboxId: "trash" });
		verbs.erase = () =>
			deleteMessages(
				[{ id: "t1", mailboxId: "trash", accountId: "acc-1" }],
				true,
			);
		const { start, offerUndo } = useBulkRun();
		verbs.run = start;
		verbs.offer = offerUndo;
		return null;
	};
	http = mockFetch(respond);
	dom = createDomHarness(options);
	dom.queryClient.setQueryData(configOperationsGetConfigQueryKey(), CONFIG);
	dom.queryClient.setQueryData(sidebarOptions().queryKey, {
		labels: [],
		folders: [
			makeMailbox({ mailboxId: "archive", fullPath: "Archive" }),
			makeMailbox({ mailboxId: "receipts", fullPath: "Receipts" }),
		].map((folder) => ({ ...folder, kind: "Folder" as const })),
	});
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
	assert.match(dom?.text() ?? "", /Moved to Archive/);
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
		(call.body?.messageIds as string[] | undefined)?.[0] === "m1"
			? new Promise((resolve) => {
					settleFirst = resolve;
				})
			: accepted,
	);
	const first = verbs.move([{ id: "m1", mailboxId: "inbox" }], "archive");
	await dom?.waitFor(() => moves()?.length === 1);
	verbs.move([{ id: "m2", mailboxId: "inbox" }], "receipts");
	await dom?.waitFor(() => undoButtons().length === 1);
	settleFirst(accepted);
	await first;
	await dom?.flush();
	assert.equal(undoButtons().length, 1);
	assert.match(dom?.text() ?? "", /Moved to Receipts/);
});

it("erasing from Trash takes the last undo down and offers none", async () => {
	const verbs = mountVerbs(() => accepted);
	verbs.move([{ id: "m1", mailboxId: "inbox" }], "archive");
	await dom?.waitFor(() => undoButtons().length === 1);
	verbs.erase();
	await dom?.waitFor(
		() =>
			http?.to("/messages/delete").length === 1 &&
			dom?.queryClient.isMutating() === 0,
	);
	await dom?.flush();
	assert.equal(undoButtons().length, 0);
});

it("a run over every match offers no undo and takes the last one down", async () => {
	const verbs = mountVerbs(() => accepted);
	verbs.move([{ id: "m1", mailboxId: "inbox" }], "archive");
	await dom?.waitFor(() => undoButtons().length === 1);
	await verbs.run({
		action: { kind: "delete" },
		mailboxId: "inbox",
		matched: 2,
		source: {
			kind: "predicate",
			fetchPage: async () => ({ ids: ["m1", "m2"] }),
		},
	});
	await dom?.flush();
	assert.equal(undoButtons().length, 0);
});

const refusesTheFirstUndo = (): Parameters<typeof mockFetch>[0] => {
	let undos = 0;
	return (call) => {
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
	};
};

it("an undo that comes too soon says so and can be tried again", async () => {
	const verbs = mountVerbs(refusesTheFirstUndo());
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

it("a new action takes down the retry of an older undo", async () => {
	const verbs = mountVerbs(refusesTheFirstUndo());
	verbs.move([{ id: "m1", mailboxId: "inbox" }], "archive");
	await dom?.waitFor(() => undoButtons().length === 1);
	dom?.click(undoButtons()[0]);
	await dom?.waitFor(() => dom?.text().includes("Try again") === true);
	verbs.move([{ id: "m1", mailboxId: "archive" }], "receipts");
	await dom?.waitFor(() => undoButtons().length === 1);
	assert.doesNotMatch(dom?.text() ?? "", /Try again/);
});

it("a run that ends late does not take the undo of a newer run", async () => {
	const verbs = mountVerbs(() => accepted);
	const run = (id: string) =>
		verbs.run({
			action: { kind: "move", destinationMailboxId: "archive" },
			mailboxId: "inbox",
			matched: 1,
			source: { kind: "targets", targets: [id] },
		});
	const older = await run("m1");
	await run("m2");
	assert.ok(older.kind === "ran");
	verbs.offer(
		"Selection updated",
		{ kind: "move", targets: [{ id: "m1", originalMailboxId: "inbox" }] },
		"inbox",
		older.mailAction,
	);
	await dom?.flush();
	assert.equal(undoButtons().length, 0);
});

const inboxMail = (count: number) =>
	Array.from({ length: count }, (_, index) => ({
		id: `i${index}`,
		mailboxId: "inbox",
	}));

it("an undo under way stops before its next request once mail moves again", async () => {
	let settleUndo: (answer: unknown) => void = () => {};
	const verbs = mountVerbs((call) =>
		call.body?.destinationMailboxId === "inbox"
			? new Promise((resolve) => {
					settleUndo = resolve;
				})
			: accepted,
	);
	verbs.move([...inboxMail(101), { id: "m2", mailboxId: "sent" }], "archive");
	await dom?.waitFor(() => undoButtons().length === 1);
	const sent = moves()?.length ?? 0;
	dom?.click(undoButtons()[0]);
	await dom?.waitFor(() => moves()?.length === sent + 1);
	await verbs.move([{ id: "m2", mailboxId: "archive" }], "receipts");
	await dom?.waitFor(() => undoButtons().length === 1);
	const newerUndo = undoButtons()[0];
	settleUndo(accepted);
	await dom?.waitFor(() => dom?.text().includes("1 more after") === true);
	assert.deepEqual(moves()?.at(-1), [["m2"], "receipts"]);
	assert.equal(undoButtons()[0], newerUndo);
	dom?.click(dom.byLabel("Dismiss information"));
	assert.match(dom?.text() ?? "", /Undo stopped.*2 messages were left/);
});

it("an undo in several requests counts every refusal in one warning", async () => {
	const verbs = mountVerbs((call) =>
		call.body?.destinationMailboxId === "inbox"
			? { successCount: 99, failureCount: 1 }
			: accepted,
	);
	verbs.move(inboxMail(200), "archive");
	await dom?.waitFor(() => undoButtons().length === 1);
	dom?.click(undoButtons()[0]);
	await dom?.waitFor(() => !dom?.text().includes("Undoing"));
	assert.match(dom?.text() ?? "", /Couldn't put back 2 of 200 messages/);
});

it("a move the server partly refused says so and offers no undo", async () => {
	const verbs = mountVerbs(() => ({ successCount: 1, failureCount: 1 }));
	await verbs.move(
		[
			{ id: "m1", mailboxId: "inbox" },
			{ id: "m2", mailboxId: "inbox" },
		],
		"archive",
	);
	await dom?.flush();
	assert.equal(undoButtons().length, 0);
	assert.match(dom?.text() ?? "", /Couldn't move 1 of 2 messages/);
});

it("an undo leaves mail alone that a second tab has moved since", async () => {
	const folderOf = new Map([
		["m1", "inbox"],
		["m2", "inbox"],
	]);
	const verbs = mountVerbs((call) => {
		if (!call.path.endsWith("/messages/move")) return accepted;
		const { messageIds, destinationMailboxId, expectedMailboxId } =
			call.body as {
				messageIds: string[];
				destinationMailboxId: string;
				expectedMailboxId?: string;
			};
		const stayed = messageIds.filter(
			(id) => !expectedMailboxId || folderOf.get(id) === expectedMailboxId,
		);
		for (const id of stayed) folderOf.set(id, destinationMailboxId);
		return {
			successCount: stayed.length,
			failureCount: messageIds.length - stayed.length,
		};
	});
	verbs.move(
		[
			{ id: "m1", mailboxId: "inbox" },
			{ id: "m2", mailboxId: "inbox" },
		],
		"archive",
	);
	await dom?.waitFor(() => undoButtons().length === 1);
	folderOf.set("m1", "trash");
	dom?.click(undoButtons()[0]);
	await dom?.waitFor(() => moves()?.length === 2);
	await dom?.waitFor(() => !dom?.text().includes("Undoing"));
	assert.deepEqual(Object.fromEntries(folderOf), { m1: "trash", m2: "inbox" });
	assert.match(
		dom?.text() ?? "",
		/Couldn't put back 1 of 2 messages.*moved or deleted after that/,
	);
});

it("a partly refused undo goes on with the other folders and offers no retry", async () => {
	const verbs = mountVerbs((call) =>
		call.body?.destinationMailboxId === "inbox"
			? { successCount: 1, failureCount: 1 }
			: accepted,
	);
	verbs.move(
		[
			{ id: "m1", mailboxId: "inbox" },
			{ id: "m2", mailboxId: "inbox" },
			{ id: "m3", mailboxId: "sent" },
		],
		"archive",
	);
	await dom?.waitFor(() => undoButtons().length === 1);
	dom?.click(undoButtons()[0]);
	await dom?.waitFor(() => !dom?.text().includes("Undoing"));
	assert.deepEqual(moves()?.slice(1), [
		[["m1", "m2"], "inbox"],
		[["m3"], "sent"],
	]);
	assert.match(dom?.text() ?? "", /Couldn't put back 1 of 2 messages/);
	assert.doesNotMatch(dom?.text() ?? "", /Try again/);
});

it("shares the one banner with an error on desktop", async () => {
	const verbs = mountVerbs(refusesTheFirstUndo(), { viewportWidth: 1440 });
	const banners = () =>
		dom?.queryAll('[aria-label="Notifications"]').length ?? 0;
	verbs.move([{ id: "m1", mailboxId: "inbox" }], "archive");
	await dom?.waitFor(() => undoButtons().length === 1);
	assert.equal(banners(), 1);
	dom?.click(undoButtons()[0]);
	await dom?.waitFor(() => dom?.text().includes("Try again") === true);
	assert.equal(banners(), 1);
	assert.doesNotMatch(dom?.text() ?? "", /Undoing/);
});

it("a banner closed on desktop does not come back as the phone's line", async () => {
	const verbs = mountVerbs(() => accepted, { viewportWidth: 1440 });
	verbs.move([{ id: "m1", mailboxId: "inbox" }], "archive");
	await dom?.waitFor(() => undoButtons().length === 1);
	dom?.click(dom.byLabel("Dismiss information"));
	act(() => setViewport({ ...DEFAULT_VIEWPORT, width: 390 }));
	await dom?.flush();
	assert.equal(undoButtons().length, 0);
});
