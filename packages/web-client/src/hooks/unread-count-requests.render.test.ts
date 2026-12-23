/**
 * One action on mail asks for the unified inbox's unread count once, and leaves
 * the list, the count and the sidebar showing what the server says after it.
 */

import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { createElement } from "react";
import { BULK_ACTION_CHUNK_SIZE } from "../lib/bulk-actions";
import { UNIFIED_INBOX } from "../lib/collection-criteria";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import {
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
} from "../test-support/fixtures";
import { type HttpMock, httpError, mockFetch } from "../test-support/http";
import {
	useCollectionThreads,
	useCollectionUnreadCount,
} from "./useCollectionThreads";
import { useDeleteMessages } from "./useDeleteMessages";
import { useToggleReadFor } from "./useMarkAsRead";
import { useMoveMessages } from "./useMoveMessages";
import { useSidebar } from "./useSidebar";
import { useToggleStar } from "./useToggleStar";

let dom: DomHarness | undefined;
let http: HttpMock | undefined;
afterEach(() => {
	dom?.close();
	http?.restore();
});

const useVerbs = () => ({
	...useToggleReadFor({ mailboxId: "inbox" }),
	...useMoveMessages({ mailboxId: "inbox" }),
	...useDeleteMessages({ mailboxId: "inbox" }),
	...useToggleStar({ mailboxId: "inbox", threadId: "thread-1", messages: [] }),
});

interface ServerOptions {
	size: number;
	unread: number;
	refuses?: boolean;
	/** Holds back the answer to the first unread count. */
	holdFirstCount?: boolean;
}

const open = ({ size, unread, refuses, holdFirstCount }: ServerOptions) => {
	let mail = Array.from({ length: size }, (_, index) =>
		makeThreadMessage({
			messageId: `m${index}`,
			mailboxId: "inbox",
			isRead: index >= unread,
		}),
	);
	const unreadMail = () => mail.filter(({ isRead }) => !isRead).length;
	let release = () => {};
	const held = new Promise<void>((resolve) => {
		release = resolve;
	});

	const seam = mockFetch(async ({ path, url, method, body }) => {
		if (path === "/sidebar")
			return makeSidebar([
				makeMailbox({
					mailboxId: "inbox",
					fullPath: "INBOX",
					unseenCount: unreadMail(),
				}),
			]);
		if (path === "/threads" && url.includes("results=false")) {
			const count = unreadMail();
			if (holdFirstCount && counts() === 1) await held;
			return { items: [], count };
		}
		if (path === "/threads") return { items: mail };
		if (method === "GET") return {};
		if (refuses) return httpError(500);
		const ids = (body?.messageIds ?? []) as string[];
		if (path === "/messages/flags")
			mail = mail.map((message) =>
				ids.includes(message.messageId)
					? { ...message, isRead: body?.isRead === true }
					: message,
			);
		if (path === "/messages/move" || path === "/messages/delete")
			mail = mail.filter(({ messageId }) => !ids.includes(messageId));
		return { successCount: ids.length, failureCount: 0 };
	});
	http = seam;
	const counts = () =>
		seam.calls.filter(({ url }) => url.includes("results=false")).length;

	let verbs: ReturnType<typeof useVerbs> | undefined;
	const Probe = () => {
		verbs = useVerbs();
		const { threads } = useCollectionThreads(UNIFIED_INBOX);
		const count = useCollectionUnreadCount(UNIFIED_INBOX);
		const { folders } = useSidebar();
		const listed = threads.filter(({ isRead }) => !isRead).length;
		return createElement(
			"output",
			null,
			`list ${listed} of ${threads.length}, count ${count}, folder ${folders[0]?.unseenCount}`,
		);
	};
	const harness = createDomHarness();
	dom = harness;
	harness.renderApp(createElement(Probe));

	return {
		counts,
		release,
		writes: () => seam.calls.filter(({ method }) => method !== "GET").length,
		shown: () => harness.query("output")?.textContent,
		verbs: () => {
			if (!verbs) throw new Error("the hooks did not render");
			return verbs;
		},
		settle: async () => {
			await harness.wait(0);
			await harness.waitFor(
				() =>
					harness.queryClient.isFetching() === 0 &&
					harness.queryClient.isMutating() === 0,
			);
		},
	};
};

const ids = (count: number) =>
	Array.from({ length: count }, (_, index) => `m${index}`);
const placed = (count: number) =>
	ids(count).map((id) => ({ id, mailboxId: "inbox", accountId: "acc-1" }));

const actions: {
	name: string;
	server: ServerOptions;
	act: (verbs: ReturnType<typeof useVerbs>) => void;
	writes?: number;
	counts?: number;
	shows: string;
}[] = [
	{
		name: "marking several emails as read",
		server: { size: 3, unread: 3 },
		act: ({ toggleReadFor }) => toggleReadFor(ids(2), true),
		shows: "list 1 of 3, count 1, folder 1",
	},
	{
		name: "marking more emails as read than one request takes",
		server: {
			size: BULK_ACTION_CHUNK_SIZE + 2,
			unread: BULK_ACTION_CHUNK_SIZE + 2,
		},
		act: ({ toggleReadFor }) =>
			toggleReadFor(ids(BULK_ACTION_CHUNK_SIZE + 1), true),
		writes: 2,
		shows: `list 1 of ${BULK_ACTION_CHUNK_SIZE + 2}, count 1, folder 1`,
	},
	{
		name: "marking an email as unread",
		server: { size: 3, unread: 0 },
		act: ({ toggleReadFor }) => toggleReadFor(ids(1), false),
		shows: "list 1 of 3, count 1, folder 1",
	},
	{
		name: "a mark-read that fails",
		server: { size: 3, unread: 3, refuses: true },
		act: ({ toggleReadFor }) => toggleReadFor(ids(1), true),
		shows: "list 3 of 3, count 3, folder 3",
	},
	{
		name: "moving an email, as archive does",
		server: { size: 3, unread: 3 },
		act: ({ moveMessages }) => void moveMessages(placed(1), "archive"),
		shows: "list 2 of 2, count 2, folder 2",
	},
	{
		name: "a move that fails",
		server: { size: 3, unread: 3, refuses: true },
		act: ({ moveMessages }) => void moveMessages(placed(1), "archive"),
		shows: "list 3 of 3, count 3, folder 3",
	},
	{
		name: "deleting an email",
		server: { size: 3, unread: 3 },
		act: ({ deleteMessages }) =>
			deleteMessages(
				placed(1).map((target) => ({ ...target, permanent: false })),
			),
		shows: "list 2 of 2, count 2, folder 2",
	},
	{
		name: "a star, which changes none",
		server: { size: 3, unread: 3 },
		act: ({ toggleStar }) => toggleStar("m0", false),
		counts: 0,
		shows: "list 3 of 3, count 3, folder 3",
	},
];

for (const { name, server, act, writes = 1, counts = 1, shows } of actions)
	test(`unread counts asked for after ${name}: ${counts}`, async () => {
		const app = open(server);
		await app.settle();
		assert.equal(app.counts(), 1, "the first load");

		act(app.verbs());
		await app.settle();

		assert.equal(app.writes(), writes);
		assert.equal(app.counts(), 1 + counts);
		assert.equal(app.shown(), shows);
	});

test("a count still loading when mail is marked read does not show the old number", async () => {
	const app = open({ size: 3, unread: 3, holdFirstCount: true });
	await dom?.waitFor(() => app.counts() === 1);

	app.verbs().toggleReadFor(ids(1), true);
	await app.settle();
	app.release();
	await app.settle();

	assert.equal(app.counts(), 2);
	assert.equal(app.shown(), "list 2 of 3, count 2, folder 2");
});

test("a star leaves a count that is still loading alone", async () => {
	const app = open({ size: 3, unread: 3, holdFirstCount: true });
	await dom?.waitFor(() => app.counts() === 1);

	app.verbs().toggleStar("m0", false);
	await dom?.waitFor(() => app.writes() === 1);
	app.release();
	await app.settle();

	assert.equal(app.counts(), 1);
	assert.equal(app.shown(), "list 3 of 3, count 3, folder 3");
});
