/**
 * Archive, Move and Delete leave mail alone that was put in another folder after it
 * was opened, also once the open conversation has been read again and knows where
 * the mail went (#219, #337). The server here takes mail as the real one does: a
 * request that names a folder leaves mail that is in another one.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import {
	OPEN_THREAD,
	snapshotThreadListQueries,
	threadListCacheKeys,
} from "../../lib/thread-list-cache";
import {
	createAppRouter,
	createDomHarness,
	createMemoryHistory,
	RouterProvider,
} from "../../test-support/browser-app";
import type { DomHarness, DomOptions } from "../../test-support/dom";
import {
	makeAccount,
	makeConfig,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
	makeUserSettings,
} from "../../test-support/fixtures";
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";
import {
	describedMessage,
	MESSAGE_ID,
	settle,
	THREAD_ID,
} from "../../test-support/intelligence-surface";

const REPLY_ID = "msg-reply";
const INBOX = "mbx-inbox";
const DESKTOP: DomOptions = { viewportWidth: 1400 };
const PHONE: DomOptions = {
	viewportWidth: 420,
	pointer: "coarse",
	orientation: "portrait",
};

const account = makeAccount({
	accountId: "acc-1",
	lastSyncAt: Date.now(),
	folderAppointments: [
		{ role: "Inbox", mailboxId: INBOX, source: "Appointed" },
		{ role: "Archive", mailboxId: "archive", source: "Appointed" },
		{ role: "Junk", mailboxId: "junk", source: "Appointed" },
		{ role: "Trash", mailboxId: "trash", source: "Appointed" },
	],
});
const folders = [
	INBOX,
	"sent",
	"archive",
	"junk",
	"trash",
	"invoices",
	"projects",
].map((mailboxId) =>
	makeMailbox({
		mailboxId,
		fullPath: mailboxId === INBOX ? "INBOX" : mailboxId,
	}),
);

let harness: DomHarness | undefined;
let http: HttpMock | undefined;
/** The folder each mail is in on the server. */
let folderOf: Map<string, string>;
/** What the server says of a mail beside its folder. */
let facts: Record<string, Partial<RemitImapThreadMessageResponse>> = {};
/** Answers a move in the place of the server. */
let onMove: (() => Promise<Response>) | undefined;
/** The lists over folders have the mail too, and not only its folder. */
let isListedEverywhere = false;
/** Starred and labels list the mail too when it is in Trash. */
let isTrashListed = false;
/** Holds the answer to a delete back. */
let deleteIsAnswered: Promise<void> | undefined;
/** Mail that the folders' lists leave out, as the Unread filter does. */
let unlisted: string | undefined;
/** Holds the conversation back until it is there. */
let conversationIsHere: Promise<void> | undefined;

afterEach(() => {
	facts = {};
	onMove = undefined;
	conversationIsHere = undefined;
	unlisted = undefined;
	deleteIsAnswered = undefined;
	isListedEverywhere = false;
	isTrashListed = false;
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
});

const rowsWhere = (isListed: (mailboxId: string) => boolean) => ({
	items: [...folderOf]
		.filter(([, mailboxId]) => isListed(mailboxId))
		.map(([messageId, mailboxId], index) =>
			makeThreadMessage({
				messageId,
				mailboxId,
				threadId: THREAD_ID,
				sentDate: 1_767_225_600_000 + index,
				isRead: true,
				...facts[messageId],
			}),
		),
});

/**
 * Opens the mail in the inbox, in a conversation with `others` in Sent. On a phone
 * it opens from the unified inbox, on a desktop from its folder.
 */
const openMail = async (
	options: DomOptions,
	others: string[] = [],
	{
		folder = INBOX,
		list = options === PHONE ? "inbox" : folder,
		othersIn = "sent",
	}: { folder?: string; list?: string; othersIn?: string } = {},
) => {
	folderOf = new Map([
		[MESSAGE_ID, folder],
		...others.map((id) => [id, othersIn] as const),
	]);
	http = mockFetch(async ({ path, body }) => {
		if (path === "/config") return makeConfig([account]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar(folders);
		if (path === "/messages/report-spam") {
			folderOf.set(MESSAGE_ID, "junk");
			return { successCount: 1, failureCount: 0 };
		}
		if (path === "/messages/delete") {
			await deleteIsAnswered;
			const { messageIds, expectedMailboxId, permanent } = body as {
				messageIds: string[];
				expectedMailboxId?: string;
				permanent?: boolean;
			};
			const taken = messageIds.filter(
				(id) =>
					(permanent || folderOf.get(id) !== "trash") &&
					[undefined, folderOf.get(id)].includes(expectedMailboxId),
			);
			for (const id of taken)
				if (permanent) folderOf.delete(id);
				else folderOf.set(id, "trash");
			return {
				successCount: taken.length,
				failureCount: messageIds.length - taken.length,
				messages: taken.map((messageId) => ({ messageId })),
			};
		}
		if (path === "/messages/move") {
			if (onMove) return onMove();
			const { messageIds, destinationMailboxId, expectedMailboxId } = body as {
				messageIds: string[];
				destinationMailboxId: string;
				expectedMailboxId?: string;
			};
			const moved = messageIds.filter((id) =>
				[expectedMailboxId ?? folderOf.get(id), destinationMailboxId].includes(
					folderOf.get(id),
				),
			);
			for (const id of moved) folderOf.set(id, destinationMailboxId);
			return {
				successCount: moved.length,
				failureCount: messageIds.length - moved.length,
			};
		}
		if (path.endsWith(`/threads/${THREAD_ID}/messages`)) {
			await conversationIsHere;
			return {
				items: rowsWhere(() => true)
					.items.filter(({ threadId }) => threadId === THREAD_ID)
					.reverse(),
			};
		}
		if (path.includes("/messages/")) return describedMessage;
		const listed = path.match(/\/mailboxes\/([^/]+)\/threads/)?.[1];
		if (listed) {
			const { items } = rowsWhere((mailboxId) => mailboxId === listed);
			return { items: items.filter((row) => row.messageId !== unlisted) };
		}
		if (path === "/threads" && isListedEverywhere)
			return rowsWhere((mailboxId) => mailboxId !== "trash" || isTrashListed);
		return { items: [] };
	});
	const mounted = createDomHarness(options);
	harness = mounted;
	const [path, query = ""] = list.split("?");
	const router = createAppRouter(
		mounted.queryClient,
		noopTelemetry,
		createMemoryHistory({
			initialEntries: [`/mail/${path}/${THREAD_ID}/${MESSAGE_ID}?${query}`],
		}),
	);
	await router.load();
	mounted.renderApp(createElement(RouterProvider, { router }));
	if (!conversationIsHere)
		await mounted.waitFor(
			() => mounted.text().includes("This message has no body content."),
			"the open mail",
			10_000,
		);
	await settle(mounted);
	return { mounted, router };
};

/** What the app does by itself once a folder has new mail. */
const readConversationAgain = async (mounted: DomHarness) => {
	mounted.queryClient.invalidateQueries({ queryKey: OPEN_THREAD });
	await settle(mounted);
};

/** Presses the first Move with this label: the newest mail is on top. */
const moveTo = async (mounted: DomHarness, trigger: string, folder: string) => {
	mounted.click(mounted.byLabel(trigger));
	await settle(mounted);
	mounted.click(mounted.byText('[role="treeitem"], [role="option"]', folder));
	mounted.click(mounted.byText("button", `Move to ${folder}`));
	await settle(mounted);
};

const archive = async (mounted: DomHarness) => {
	mounted.click(mounted.byText("button", "Archive"));
	await settle(mounted);
};

const pressKey = async (mounted: DomHarness, key: string) => {
	mounted.dispatch(
		mounted.window,
		new mounted.window.KeyboardEvent("keydown", { key, bubbles: true }),
	);
	await settle(mounted);
};

/** Puts the cursor of a folder's list on the open mail, which is at the top. */
const pointAtOpenMail = (mounted: DomHarness) => pressKey(mounted, "j");

/** Deletes the whole conversation. */
const deleteAll = async (mounted: DomHarness) => {
	mounted.click(mounted.byLabel("Move to Trash"));
	await settle(mounted);
};

/** Deletes one mail from its own menu: the newest is on top. */
const deleteFromMenu = async (mounted: DomHarness) => {
	mounted.click(mounted.byLabel("More actions"));
	await settle(mounted);
	mounted.click(mounted.byText('[role="menuitem"]', "Delete"));
	await settle(mounted);
};

/** Deletes the open mail from the phone's bar. */
const deleteFromBar = async (mounted: DomHarness, label = "Trash") => {
	mounted.click(mounted.byText("button", label));
	await settle(mounted);
};

/** What the server says of a mail whose delete was given up. */
const GIVEN_UP_DELETE = {
	syncStatus: "abandoned",
	abandonedMutation: "delete",
} as const;

const deleteAgain = async (mounted: DomHarness) => {
	mounted.click(mounted.byText("button", "Delete again"));
	await settle(mounted);
};

/**
 * Whether the inbox still lists the mail. Read from what the app holds of its lists,
 * because a list without a height draws no rows here.
 */
const isListed = ({ queryClient }: DomHarness) =>
	snapshotThreadListQueries(queryClient, threadListCacheKeys([INBOX])).some(
		({ data }) => JSON.stringify(data).includes(MESSAGE_ID),
	);

const ERASES = /Permanently delete 1 message\?/;

const eraseAfterQuestion = async (mounted: DomHarness) => {
	assert.match(mounted.text(), ERASES);
	mounted.click(mounted.byText("button", "Delete permanently"));
	await settle(mounted);
};

/** What the app says of a move that was refused for the same reason. */
const LEFT_ALONE =
	/Couldn't delete this message.*Something else moved or changed it, so Remit left it where it is now\./s;

const inFolders = () => Object.fromEntries(folderOf);

describe("mail that was put in another folder after it was opened", () => {
	for (const isReadAgain of [false, true]) {
		const when = isReadAgain
			? ", once the conversation was read again"
			: ", while the app doesn't know yet";
		const fileElsewhere = async (mounted: DomHarness) => {
			folderOf.set(MESSAGE_ID, "invoices");
			if (isReadAgain) await readConversationAgain(mounted);
		};

		it(`stays there when it is archived on a phone${when}`, async () => {
			const { mounted, router } = await openMail(PHONE);
			await fileElsewhere(mounted);

			await archive(mounted);

			assert.deepEqual(inFolders(), { [MESSAGE_ID]: "invoices" });
			assert.match(mounted.text(), /Couldn't move this message/);
			assert.equal(router.state.location.pathname, "/mail/inbox");
		});

		it(`stays there when its conversation is moved, and the rest moves${when}`, async () => {
			const { mounted } = await openMail(DESKTOP, [REPLY_ID]);
			await fileElsewhere(mounted);

			await moveTo(mounted, "Move to mailbox", "projects");

			assert.deepEqual(inFolders(), {
				[REPLY_ID]: "projects",
				[MESSAGE_ID]: "invoices",
			});
			assert.match(mounted.text(), /Couldn't move 1 of 2 messages/);
		});

		it(`stays there when it is moved from its own menu${when}`, async () => {
			const { mounted } = await openMail(DESKTOP);
			await fileElsewhere(mounted);

			await moveTo(mounted, "Move this message", "projects");

			assert.deepEqual(inFolders(), { [MESSAGE_ID]: "invoices" });
			assert.match(mounted.text(), /Couldn't move this message/);
		});

		it(`stays there when it is marked as junk from the keyboard${when}`, async () => {
			const { mounted } = await openMail(DESKTOP);
			await fileElsewhere(mounted);

			await pressKey(mounted, "!");

			assert.deepEqual(inFolders(), { [MESSAGE_ID]: "invoices" });
			assert.match(mounted.text(), /Couldn't move this message/);
		});

		it(`stays there when it is deleted on a phone${when}`, async () => {
			const { mounted, router } = await openMail(PHONE);
			await fileElsewhere(mounted);

			mounted.click(mounted.byText("button", "Trash"));
			await settle(mounted);

			assert.deepEqual(inFolders(), { [MESSAGE_ID]: "invoices" });
			assert.match(mounted.text(), LEFT_ALONE);
			assert.equal(router.state.location.pathname, "/mail/inbox");
		});

		it(`stays there when its conversation is deleted, and the rest goes${when}`, async () => {
			const { mounted } = await openMail(DESKTOP, [REPLY_ID]);
			await fileElsewhere(mounted);

			await deleteAll(mounted);

			assert.deepEqual(inFolders(), {
				[REPLY_ID]: "trash",
				[MESSAGE_ID]: "invoices",
			});
			assert.match(mounted.text(), /Couldn't delete 1 of 2 messages/);
		});

		it(`stays there when it is deleted from its own menu${when}`, async () => {
			const { mounted } = await openMail(DESKTOP);
			await fileElsewhere(mounted);

			await deleteFromMenu(mounted);

			assert.deepEqual(inFolders(), { [MESSAGE_ID]: "invoices" });
			assert.match(mounted.text(), LEFT_ALONE);
		});

		it(`stays there when it is deleted from the keyboard${when}`, async () => {
			const { mounted } = await openMail(DESKTOP);
			await fileElsewhere(mounted);

			await pressKey(mounted, "#");

			assert.deepEqual(inFolders(), { [MESSAGE_ID]: "invoices" });
			assert.match(mounted.text(), LEFT_ALONE);
		});
	}

	/** Two mails of two conversations, in every list, with the first one open. */
	const openFirstOfTwo = async (list: string) => {
		isListedEverywhere = true;
		const inEveryList = {
			accountId: "acc-1",
			hasStars: true,
			subject: "project",
		};
		facts = {
			[MESSAGE_ID]: inEveryList,
			"msg-next": { ...inEveryList, threadId: "thread-next" },
		};
		const opened = await openMail(DESKTOP, ["msg-next"], {
			list,
			othersIn: INBOX,
		});
		if (list === INBOX) await pointAtOpenMail(opened.mounted);
		return opened;
	};

	for (const list of ["flagged", "label/label-1", "inbox?q=project", INBOX])
		for (const isReadAgain of [false, true])
			it(`stays there on # in /${list}, and so does the next mail, until # is pressed again, ${isReadAgain ? "once the list was read again" : "while the app doesn't know yet"}`, async () => {
				const { mounted } = await openFirstOfTwo(list);
				folderOf.set(MESSAGE_ID, "invoices");
				if (isReadAgain) mounted.queryClient.invalidateQueries();
				await settle(mounted);

				await pressKey(mounted, "#");

				assert.deepEqual(inFolders(), {
					[MESSAGE_ID]: "invoices",
					"msg-next": INBOX,
				});
				assert.match(mounted.text(), LEFT_ALONE);

				await pressKey(mounted, "#");

				assert.deepEqual(inFolders(), {
					[MESSAGE_ID]: "trash",
					"msg-next": INBOX,
				});
			});

	it("goes to Trash without its conversation on a second #, as the last mail of its folder", async () => {
		const { mounted } = await openMail(DESKTOP, [REPLY_ID]);
		await pointAtOpenMail(mounted);
		folderOf.set(MESSAGE_ID, "invoices");

		await pressKey(mounted, "#");
		await pressKey(mounted, "#");

		assert.deepEqual(inFolders(), {
			[MESSAGE_ID]: "trash",
			[REPLY_ID]: "sent",
		});
	});

	it("stays there on # in its folder, and the rest of its conversation too, as the last mail of the list", async () => {
		const { mounted } = await openMail(DESKTOP, [REPLY_ID]);
		await pointAtOpenMail(mounted);
		folderOf.set(MESSAGE_ID, "invoices");
		mounted.queryClient.invalidateQueries();
		await settle(mounted);

		await pressKey(mounted, "#");

		assert.deepEqual(inFolders(), {
			[MESSAGE_ID]: "invoices",
			[REPLY_ID]: "sent",
		});
		assert.match(mounted.text(), LEFT_ALONE);
	});

	for (const state of ["is still loading", "didn't load"])
		it(`says on # that the open conversation ${state}, once its row has left`, async () => {
			const loaded = Promise.withResolvers<void>();
			conversationIsHere = loaded.promise;
			facts["msg-next"] = { threadId: "thread-next" };
			const { mounted } = await openMail(DESKTOP, ["msg-next"], {
				othersIn: INBOX,
			});
			await pointAtOpenMail(mounted);
			folderOf.set(MESSAGE_ID, "invoices");
			mounted.queryClient.invalidateQueries();
			if (state === "didn't load") loaded.reject(new Error("no answer"));
			await settle(mounted);

			await pressKey(mounted, "#");

			assert.match(mounted.text(), /This conversation hasn't loaded yet/);
			assert.deepEqual(inFolders(), {
				[MESSAGE_ID]: "invoices",
				"msg-next": INBOX,
			});
			loaded.resolve();
			await settle(mounted);
		});

	it("does not take the place of a reply the person began on the next mail", async () => {
		const { mounted, router } = await openFirstOfTwo(INBOX);
		const answer = Promise.withResolvers<void>();
		deleteIsAnswered = answer.promise;
		folderOf.set(MESSAGE_ID, "invoices");
		await pressKey(mounted, "#");
		await pressKey(mounted, "r");
		const reply = router.state.location.pathname;
		assert.match(reply, /msg-next/);

		answer.resolve();
		await settle(mounted);

		assert.match(mounted.text(), LEFT_ALONE);
		assert.equal(router.state.location.pathname, reply);
	});
});

describe("mail that was put in another folder after Remit gave a copy of it up", () => {
	it("stays there when it is moved, because nothing on screen says it went", async () => {
		const { mounted } = await openMail(DESKTOP);
		folderOf.set(MESSAGE_ID, "invoices");
		// Every version of data-ports reads a copy that was given up from this pair.
		facts[MESSAGE_ID] = { syncStatus: "abandoned", abandonedMutation: "copy" };
		await readConversationAgain(mounted);

		await moveTo(mounted, "Move this message", "projects");

		assert.deepEqual(inFolders(), { [MESSAGE_ID]: "invoices" });
		assert.match(mounted.text(), /Couldn't move this message/);
	});
});

describe("mail that was put in Trash after it was opened", () => {
	it("stays there without a word when its conversation is deleted", async () => {
		const { mounted } = await openMail(DESKTOP, [REPLY_ID]);
		folderOf.set(REPLY_ID, "trash");
		await readConversationAgain(mounted);

		await deleteAll(mounted);

		assert.deepEqual(inFolders(), {
			[REPLY_ID]: "trash",
			[MESSAGE_ID]: "trash",
		});
		assert.doesNotMatch(mounted.text(), /Couldn't/);
	});

	for (const { how, options, list, press, isListRead } of [
		...["inbox", INBOX].map((list) => ({
			how: `on a phone in /${list}`,
			options: PHONE,
			list,
			press: deleteFromBar,
			isListRead: false,
		})),
		{
			how: "from the keyboard on a phone",
			options: PHONE,
			list: "inbox",
			press: (mounted: DomHarness) => pressKey(mounted, "#"),
			isListRead: false,
		},
		...[INBOX, "inbox"].flatMap((list) => [
			{
				how: `from its own menu in /${list}`,
				options: DESKTOP,
				list,
				press: deleteFromMenu,
				isListRead: false,
			},
			{
				how: `from the bar in /${list}`,
				options: DESKTOP,
				list,
				press: deleteAll,
				isListRead: false,
			},
			{
				how: `from the keyboard in /${list}`,
				options: DESKTOP,
				list,
				press: (mounted: DomHarness) => pressKey(mounted, "#"),
				// While the list still has the mail, the key acts on its row there.
				isListRead: true,
			},
		]),
	])
		it(`stays there without a word when it is deleted ${how}`, async () => {
			isListedEverywhere = true;
			const { mounted, router } = await openMail(options, [], { list });
			folderOf.set(MESSAGE_ID, "trash");
			await readConversationAgain(mounted);
			if (isListRead) mounted.queryClient.invalidateQueries();
			await settle(mounted);
			assert.equal(isListed(mounted), !isListRead);

			await press(mounted);

			assert.doesNotMatch(mounted.text(), /Permanently delete|Couldn't/);
			assert.deepEqual(inFolders(), { [MESSAGE_ID]: "trash" });
			assert.equal(router.state.location.pathname, `/mail/${list}`);
			assert.equal(isListed(mounted), false);
		});

	// The server leaves a Trash out of these lists only when the mail server marks it.
	for (const list of ["flagged", "label/label-1"])
		it(`stays there without a word on # in /${list}, which still lists it`, async () => {
			isListedEverywhere = true;
			isTrashListed = true;
			facts[MESSAGE_ID] = { accountId: "acc-1", hasStars: true };
			const { mounted, router } = await openMail(DESKTOP, [], { list });
			folderOf.set(MESSAGE_ID, "trash");
			await readConversationAgain(mounted);
			mounted.queryClient.invalidateQueries();
			await settle(mounted);

			await pressKey(mounted, "#");

			assert.doesNotMatch(mounted.text(), /Permanently delete|Couldn't/);
			assert.deepEqual(inFolders(), { [MESSAGE_ID]: "trash" });
			assert.equal(router.state.location.pathname, `/mail/${list}`);
		});

	for (const list of ["flagged", INBOX])
		it(`stays there on a second # in /${list}, after the first one was refused`, async () => {
			isListedEverywhere = true;
			isTrashListed = true;
			facts[MESSAGE_ID] = { accountId: "acc-1", hasStars: true };
			facts["msg-next"] = { ...facts[MESSAGE_ID], threadId: "thread-next" };
			const { mounted } = await openMail(DESKTOP, ["msg-next"], {
				list,
				othersIn: INBOX,
			});
			if (list === INBOX) await pointAtOpenMail(mounted);
			folderOf.set(MESSAGE_ID, "trash");
			await pressKey(mounted, "#");
			assert.match(mounted.text(), LEFT_ALONE);

			await pressKey(mounted, "#");

			assert.doesNotMatch(mounted.text(), /Permanently delete|Couldn't/);
			assert.deepEqual(inFolders(), {
				[MESSAGE_ID]: "trash",
				"msg-next": INBOX,
			});
		});

	for (const [where, options] of [
		["a phone", PHONE],
		["a desktop", DESKTOP],
	] as const)
		it(`stays there without a word on "Delete again" on ${where}`, async () => {
			facts[MESSAGE_ID] = GIVEN_UP_DELETE;
			const { mounted, router } = await openMail(options, [], { list: INBOX });
			folderOf.set(MESSAGE_ID, "trash");
			await readConversationAgain(mounted);

			assert.equal(isListed(mounted), true);

			await deleteAgain(mounted);

			assert.doesNotMatch(mounted.text(), /Permanently delete|Couldn't/);
			assert.deepEqual(inFolders(), { [MESSAGE_ID]: "trash" });
			assert.equal(router.state.location.pathname, `/mail/${INBOX}`);
			assert.equal(isListed(mounted), false);
		});

	it('stays there on "Delete again" after the person\'s own delete was given up', async () => {
		const { mounted } = await openMail(DESKTOP, [REPLY_ID]);
		await deleteFromMenu(mounted);
		assert.equal(folderOf.get(REPLY_ID), "trash");
		facts[REPLY_ID] = GIVEN_UP_DELETE;
		folderOf.set(REPLY_ID, "sent");
		await readConversationAgain(mounted);
		folderOf.set(REPLY_ID, "trash");
		await readConversationAgain(mounted);

		await deleteAgain(mounted);

		assert.doesNotMatch(mounted.text(), /Permanently delete|Couldn't/);
		assert.equal(folderOf.get(REPLY_ID), "trash");
	});

	it("stays there when its delete had to wait for the mail", async () => {
		const loaded = Promise.withResolvers<void>();
		conversationIsHere = loaded.promise;
		const { mounted } = await openMail(DESKTOP, [], { list: "inbox" });
		await deleteAll(mounted);

		folderOf.set(MESSAGE_ID, "trash");
		loaded.resolve();
		await settle(mounted);

		assert.doesNotMatch(mounted.text(), /Permanently delete|Couldn't/);
		assert.deepEqual(inFolders(), { [MESSAGE_ID]: "trash" });
	});

	it("stays there on a second Delete, after the first one was refused", async () => {
		const { mounted } = await openMail(DESKTOP, [REPLY_ID]);
		folderOf.set(REPLY_ID, "trash");
		await deleteFromMenu(mounted);
		assert.match(mounted.text(), LEFT_ALONE);

		await deleteFromMenu(mounted);

		assert.doesNotMatch(mounted.text(), /Permanently delete|Couldn't/);
		assert.equal(folderOf.get(REPLY_ID), "trash");
	});
});

describe("mail the person knows to be in Trash", () => {
	it("is erased after a question when it was opened there on a phone", async () => {
		const { mounted } = await openMail(PHONE, [], {
			folder: "trash",
			list: "trash",
		});

		await deleteFromBar(mounted, "Delete");
		await eraseAfterQuestion(mounted);

		assert.deepEqual(inFolders(), {});
	});

	for (const [how, press] of [
		["its own menu", deleteFromMenu],
		["the bar", deleteAll],
	] as const)
		it(`is erased after a question when it was opened there, from ${how}`, async () => {
			const { mounted } = await openMail(DESKTOP, [], { folder: "trash" });

			await press(mounted);
			await eraseAfterQuestion(mounted);

			assert.deepEqual(inFolders(), {});
		});

	it("is erased after a question on # when it was in Trash as it was opened from Starred", async () => {
		isListedEverywhere = true;
		isTrashListed = true;
		facts[MESSAGE_ID] = { accountId: "acc-1", hasStars: true };
		const { mounted } = await openMail(DESKTOP, [], {
			folder: "trash",
			list: "flagged",
		});

		await pressKey(mounted, "#");
		await eraseAfterQuestion(mounted);

		assert.deepEqual(inFolders(), {});
	});

	it('is erased after a question on "Delete again" when it was opened there', async () => {
		facts[MESSAGE_ID] = GIVEN_UP_DELETE;
		const { mounted } = await openMail(DESKTOP, [], { folder: "trash" });

		await deleteAgain(mounted);
		await eraseAfterQuestion(mounted);

		assert.deepEqual(inFolders(), {});
	});

	for (const state of ["came late", "didn't load"])
		it(`is erased after a question when a # was refused before and its conversation ${state}`, async () => {
			const loaded = Promise.withResolvers<void>();
			conversationIsHere = loaded.promise;
			const { mounted, router } = await openMail(DESKTOP);
			await pointAtOpenMail(mounted);
			folderOf.set(MESSAGE_ID, "trash");
			await pressKey(mounted, "#");
			assert.match(mounted.text(), LEFT_ALONE);
			if (state === "came late") loaded.resolve();
			else loaded.reject(new Error("no answer"));
			await settle(mounted);
			conversationIsHere = undefined;

			for (const path of [
				"/mail/trash",
				`/mail/trash/${THREAD_ID}/${MESSAGE_ID}`,
			]) {
				router.history.push(path);
				await settle(mounted);
			}
			await deleteFromMenu(mounted);
			await eraseAfterQuestion(mounted);

			assert.deepEqual(inFolders(), {});
		});

	it("is asked about alone on # again after the question was cancelled, without a row", async () => {
		const { mounted } = await openMail(DESKTOP, [REPLY_ID], {
			folder: "trash",
			othersIn: "trash",
		});
		await pointAtOpenMail(mounted);
		unlisted = MESSAGE_ID;
		mounted.queryClient.invalidateQueries();
		await settle(mounted);
		await pressKey(mounted, "#");
		assert.match(mounted.text(), ERASES);
		mounted.click(mounted.byText("button", "Cancel"));
		await settle(mounted);
		assert.doesNotMatch(mounted.text(), ERASES);

		await pressKey(mounted, "#");
		await eraseAfterQuestion(mounted);

		assert.deepEqual(inFolders(), { [REPLY_ID]: "trash" });
	});

	it("is erased after a question once the person moved it there", async () => {
		const { mounted } = await openMail(DESKTOP, [REPLY_ID]);
		await moveTo(mounted, "Move this message", "trash");
		assert.equal(folderOf.get(REPLY_ID), "trash");

		await deleteFromMenu(mounted);
		await eraseAfterQuestion(mounted);

		assert.deepEqual(inFolders(), { [MESSAGE_ID]: INBOX });
	});
});

describe("mail that was put in another folder after it was opened, moved again", () => {
	it("stays there when its move is chosen again after one that failed", async () => {
		const { mounted } = await openMail(DESKTOP, [REPLY_ID]);
		folderOf.set(REPLY_ID, "invoices");
		await readConversationAgain(mounted);

		const answer = Promise.withResolvers<Response>();
		onMove = () => answer.promise;
		await moveTo(mounted, "Move this message", "projects");
		// The move takes it off the screen until the answer is there.
		assert.equal(
			mounted.queryAll('[aria-label="Move this message"]').length,
			1,
		);
		answer.resolve(httpError(409));
		await settle(mounted);
		assert.match(mounted.text(), /Couldn't move this message/);
		onMove = undefined;
		await moveTo(mounted, "Move this message", "projects");

		assert.equal(folderOf.get(REPLY_ID), "invoices");
	});
});

describe("mail the screen says was moved", () => {
	it("goes back on the first Undo of what Remit moved", async () => {
		facts[MESSAGE_ID] = {
			autoMoved: { fromMailboxId: INBOX, destinationMailboxId: "invoices" },
		};
		const { mounted } = await openMail(DESKTOP);
		folderOf.set(MESSAGE_ID, "invoices");
		await readConversationAgain(mounted);
		assert.match(mounted.text(), /Moved from .* by Remit/);

		mounted.click(mounted.byText("button", "Undo"));
		await settle(mounted);

		assert.deepEqual(inFolders(), { [MESSAGE_ID]: INBOX });
		assert.doesNotMatch(mounted.text(), /Couldn't/);
	});

	for (const { by, folder, autoMoved } of [
		{
			by: "a filter",
			folder: "invoices",
			autoMoved: { fromMailboxId: INBOX, destinationMailboxId: "invoices" },
		},
		{
			by: "Remit",
			folder: "junk",
			autoMoved: { action: "MoveToJunk", fromPlacement: "inbox" },
		},
	] as const) {
		const file = async (mounted: DomHarness) => {
			folderOf.set(MESSAGE_ID, folder);
			facts[MESSAGE_ID] = { autoMoved };
			await readConversationAgain(mounted);
			assert.match(mounted.text(), /Moved from .* by Remit/);
		};

		it(`is deleted on the first press once ${by} filed it`, async () => {
			const { mounted } = await openMail(PHONE);
			await file(mounted);

			mounted.click(mounted.byText("button", "Trash"));
			await settle(mounted);

			assert.deepEqual(inFolders(), { [MESSAGE_ID]: "trash" });
			assert.doesNotMatch(mounted.text(), /Couldn't/);
		});

		it(`moves with its conversation on the first try once ${by} filed it`, async () => {
			const { mounted } = await openMail(DESKTOP, [REPLY_ID]);
			await file(mounted);

			await moveTo(mounted, "Move to mailbox", "projects");

			assert.deepEqual(inFolders(), {
				[REPLY_ID]: "projects",
				[MESSAGE_ID]: "projects",
			});
			assert.doesNotMatch(mounted.text(), /Couldn't/);
		});
	}

	it("stays where a filter filed it while its card is closed, which doesn't say so", async () => {
		const { mounted } = await openMail(DESKTOP, ["msg-closed", REPLY_ID]);
		folderOf.set("msg-closed", "invoices");
		facts["msg-closed"] = {
			autoMoved: { fromMailboxId: "sent", destinationMailboxId: "invoices" },
		};
		await readConversationAgain(mounted);
		assert.doesNotMatch(mounted.text(), /Moved from/);

		await deleteAll(mounted);

		assert.deepEqual(inFolders(), {
			[MESSAGE_ID]: "trash",
			"msg-closed": "invoices",
			[REPLY_ID]: "trash",
		});
		assert.match(mounted.text(), /Couldn't delete 1 of 3 messages/);
	});

	for (const trigger of ["Move again", "Move this message"])
		it(`moves on the first try once Remit gave its move up: ${trigger}`, async () => {
			const { mounted } = await openMail(DESKTOP, [REPLY_ID]);
			await moveTo(mounted, "Move this message", "invoices");
			assert.equal(folderOf.get(REPLY_ID), "invoices");
			folderOf.set(REPLY_ID, "sent");
			facts[REPLY_ID] = { syncStatus: "abandoned", abandonedMutation: "move" };
			await readConversationAgain(mounted);

			await moveTo(mounted, trigger, "projects");

			assert.equal(folderOf.get(REPLY_ID), "projects");
			assert.doesNotMatch(mounted.text(), /Couldn't/);
		});

	it("moves on the first try once Remit gave its delete up", async () => {
		const { mounted } = await openMail(DESKTOP, [REPLY_ID]);
		await deleteFromMenu(mounted);
		assert.equal(folderOf.get(REPLY_ID), "trash");
		folderOf.set(REPLY_ID, "sent");
		facts[REPLY_ID] = { syncStatus: "abandoned", abandonedMutation: "delete" };
		await readConversationAgain(mounted);

		await moveTo(mounted, "Move this message", "projects");

		assert.equal(folderOf.get(REPLY_ID), "projects");
		assert.doesNotMatch(mounted.text(), /Couldn't/);
	});
});

describe("mail that is where it was opened", () => {
	it("goes to Trash on # in its folder, and the next mail on another #", async () => {
		facts["msg-next"] = { threadId: "thread-next" };
		const { mounted } = await openMail(DESKTOP, ["msg-next"], {
			othersIn: INBOX,
		});
		await pointAtOpenMail(mounted);

		await pressKey(mounted, "#");
		assert.deepEqual(inFolders(), {
			[MESSAGE_ID]: "trash",
			"msg-next": INBOX,
		});

		await pressKey(mounted, "#");
		assert.deepEqual(inFolders(), {
			[MESSAGE_ID]: "trash",
			"msg-next": "trash",
		});
	});

	it("moves out of Spam after it was reported", async () => {
		facts[MESSAGE_ID] = {
			labels: [{ labelId: "label-1", name: "Spam", color: "Default" }],
			spamVerdict: {
				state: "Checked",
				score: 6,
				action: "Warn",
				kind: "Spam",
				reasons: [],
				modelOutcome: "Answered",
				decidedBy: "Inline",
			},
		};
		const { mounted } = await openMail(DESKTOP);
		mounted.click(mounted.byText("button", "Report spam"));
		await settle(mounted);
		assert.deepEqual(inFolders(), { [MESSAGE_ID]: "junk" });

		await moveTo(mounted, "Move this message", "projects");

		assert.deepEqual(inFolders(), { [MESSAGE_ID]: "projects" });
		assert.doesNotMatch(mounted.text(), /Couldn't/);
	});

	it("is archived on a phone without a word", async () => {
		const { mounted } = await openMail(PHONE);

		await archive(mounted);

		assert.deepEqual(inFolders(), { [MESSAGE_ID]: "archive" });
		assert.doesNotMatch(mounted.text(), /Couldn't/);
	});

	it("moves with its conversation, from every folder that holds a part", async () => {
		const { mounted } = await openMail(DESKTOP, [REPLY_ID]);

		await moveTo(mounted, "Move to mailbox", "projects");

		assert.deepEqual(inFolders(), {
			[REPLY_ID]: "projects",
			[MESSAGE_ID]: "projects",
		});
		assert.doesNotMatch(mounted.text(), /Couldn't/);
	});

	it("is deleted with its conversation, from every folder that holds a part", async () => {
		const { mounted, router } = await openMail(DESKTOP, [REPLY_ID]);

		await deleteAll(mounted);

		assert.deepEqual(inFolders(), {
			[REPLY_ID]: "trash",
			[MESSAGE_ID]: "trash",
		});
		assert.equal(router.state.location.pathname, `/mail/${INBOX}`);
		assert.doesNotMatch(mounted.text(), /Couldn't/);
	});

	it("moves again after the app itself moved it", async () => {
		const { mounted } = await openMail(DESKTOP, [REPLY_ID]);
		const moveReply = async (folder: string) => {
			await mounted.waitFor(
				() => mounted.queryAll('[aria-label="Move this message"]').length === 2,
				"both mails",
			);
			await moveTo(mounted, "Move this message", folder);
			assert.equal(folderOf.get(REPLY_ID), folder);
		};

		await moveReply("invoices");
		await moveReply("projects");

		assert.deepEqual(inFolders(), {
			[REPLY_ID]: "projects",
			[MESSAGE_ID]: INBOX,
		});
		assert.doesNotMatch(mounted.text(), /Couldn't/);
	});
});
