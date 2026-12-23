import assert from "node:assert/strict";
import { describe, type TestContext, test } from "node:test";
import {
	syncOperationsGetSyncStatusQueryKey,
	threadDetailOperationsListThreadMessagesOptions,
	unifiedThreadOperationsListAllThreadsOptions,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapMailboxSyncProgress } from "@remit/api-http-client/types.gen.ts";
import type { NavMailboxRole } from "@remit/ui";
import { useQueries, useQuery } from "@tanstack/react-query";
import { act, createElement } from "react";
import { readTrashByAccount } from "../hooks/useArchiveMailbox";
import { type RowSwipes, useRowSwipes } from "../hooks/useRowSwipes";
import { createDomHarness } from "../test-support/dom";
import { makeAccount, makeConfig, makeSidebar } from "../test-support/fixtures";
import { mockFetch } from "../test-support/http";
import { configOptions } from "./config-options";
import { MailContext, useMailContext } from "./mail-context";
import {
	grownMailboxIds,
	hasGrown,
	highWaterMarksFrom,
	MailFreshnessProvider,
} from "./mail-freshness.js";
import type { ResultFolderIndex } from "./result-folder";

const mailbox = (
	mailboxId: string,
	messagesTotal: number,
	highWaterMarkUid: number,
): RemitImapMailboxSyncProgress => ({
	mailboxId,
	fullPath: mailboxId,
	phase: "complete",
	messagesTotal,
	messagesSynced: messagesTotal,
	highWaterMarkUid,
});

const roles = (
	entries: Record<string, NavMailboxRole | undefined>,
): ResultFolderIndex =>
	new Map(
		Object.entries(entries).map(([id, role]) => [id, role ? { role } : {}]),
	);

describe("hasGrown", () => {
	test("false when nothing changed", () => {
		const baseline = new Map([["mb-1", 100]]);
		const current = new Map([["mb-1", 100]]);
		assert.equal(hasGrown(baseline, current), false);
	});

	test("true when a mailbox took a UID above the highest one seen", () => {
		const baseline = new Map([["mb-1", 100]]);
		const current = new Map([["mb-1", 101]]);
		assert.equal(hasGrown(baseline, current), true);
	});

	test("a mailbox missing from the baseline counts from zero", () => {
		const baseline = new Map<string, number>();
		const current = new Map([["mb-1", 1]]);
		assert.equal(hasGrown(baseline, current), true);
	});

	test("a mailbox that has never taken a message is not growth", () => {
		const baseline = new Map<string, number>();
		const current = new Map([["mb-1", 0]]);
		assert.equal(hasGrown(baseline, current), false);
	});

	test("one mailbox growing is enough even if others are unchanged", () => {
		const baseline = new Map([
			["mb-1", 100],
			["mb-2", 50],
		]);
		const current = new Map([
			["mb-1", 100],
			["mb-2", 51],
		]);
		assert.equal(hasGrown(baseline, current), true);
	});
});

describe("highWaterMarksFrom", () => {
	test("keeps a mailbox with no resolved role (a custom folder)", () => {
		const marks = highWaterMarksFrom([mailbox("mb-custom", 5, 42)], roles({}));
		assert.deepEqual([...marks], [["mb-custom", 42]]);
	});

	test("keeps Inbox and Junk — both are places new mail actually arrives", () => {
		const marks = highWaterMarksFrom(
			[mailbox("mb-inbox", 5, 42), mailbox("mb-junk", 2, 7)],
			roles({ "mb-inbox": "inbox", "mb-junk": "junk" }),
		);
		assert.deepEqual(new Set(marks.keys()), new Set(["mb-inbox", "mb-junk"]));
	});

	for (const role of ["sent", "drafts", "trash", "archive"] as const) {
		test(`drops ${role} — its own new messages are the user's doing, not an arrival`, () => {
			const marks = highWaterMarksFrom(
				[mailbox("mb-1", 5, 42)],
				roles({ "mb-1": role }),
			);
			assert.equal(marks.has("mb-1"), false);
		});
	}

	test("a delete (Inbox shrinks, Trash grows) never reads as an arrival", () => {
		const folders = roles({ "mb-inbox": "inbox", "mb-trash": "trash" });
		const baseline = highWaterMarksFrom(
			[mailbox("mb-inbox", 10, 100), mailbox("mb-trash", 3, 20)],
			folders,
		);
		const afterDelete = highWaterMarksFrom(
			[mailbox("mb-inbox", 9, 100), mailbox("mb-trash", 4, 21)],
			folders,
		);
		assert.equal(hasGrown(baseline, afterDelete), false);
	});

	// Issue #771: the arrival and the departure land in the same sync round, so
	// the Inbox total nets to zero and the count-based reading saw nothing. The
	// arrival is a UID above the highest one seen, and that is what surfaces it.
	test("an arrival alongside a departure surfaces, though the total is unchanged", () => {
		const folders = roles({ "mb-inbox": "inbox", "mb-trash": "trash" });
		const baseline = highWaterMarksFrom(
			[mailbox("mb-inbox", 10, 100), mailbox("mb-trash", 3, 20)],
			folders,
		);
		const afterArrivalAndDeparture = highWaterMarksFrom(
			[mailbox("mb-inbox", 10, 101), mailbox("mb-trash", 4, 21)],
			folders,
		);
		assert.equal(hasGrown(baseline, afterArrivalAndDeparture), true);
	});

	test("real new mail in Inbox still reads as an arrival alongside an unrelated delete", () => {
		const folders = roles({ "mb-inbox": "inbox", "mb-trash": "trash" });
		const baseline = highWaterMarksFrom(
			[mailbox("mb-inbox", 10, 100), mailbox("mb-trash", 3, 20)],
			folders,
		);
		const afterArrivalAndDelete = highWaterMarksFrom(
			[mailbox("mb-inbox", 11, 101), mailbox("mb-trash", 4, 21)],
			folders,
		);
		assert.equal(hasGrown(baseline, afterArrivalAndDelete), true);
	});
});

describe("grownMailboxIds", () => {
	// The invalidation half of the same reading: which folders' listings are
	// now behind the server, so an open tab reloads exactly those.
	test("names only the mailboxes that took a higher UID", () => {
		const baseline = new Map([
			["mb-1", 100],
			["mb-2", 40],
			["mb-3", 70],
		]);
		const current = new Map([
			["mb-1", 120],
			["mb-2", 40],
			["mb-3", 70],
		]);

		assert.deepEqual(grownMailboxIds(baseline, current), ["mb-1"]);
	});

	test("counts a folder absent from the baseline from zero", () => {
		assert.deepEqual(grownMailboxIds(new Map(), new Map([["mb-new", 3]])), [
			"mb-new",
		]);
	});

	test("is empty when nothing moved", () => {
		const marks = new Map([["mb-1", 100]]);
		assert.deepEqual(grownMailboxIds(marks, new Map(marks)), []);
	});
});

test("mail landing only in Sent refreshes the open thread once and no thread list", async (t) => {
	const accounts = ["a", "b"].map((accountId) =>
		makeAccount({ accountId, lastSyncAt: Date.now() }),
	);
	const resultFolderIndex = roles({ "sent-a": "sent", "sent-b": "sent" });
	const http = mockFetch(() => ({ items: [] }));
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
	});
	const reportSentUid = (uid: number) =>
		act(() => {
			for (const { accountId } of accounts)
				dom.queryClient.setQueryData(
					syncOperationsGetSyncStatusQueryKey({ path: { accountId } }),
					{
						accountId,
						syncPhase: "complete",
						mailboxes: [mailbox(`sent-${accountId}`, uid, uid)],
					},
				);
		});
	function OpenThread() {
		useQueries({
			queries: [
				threadDetailOperationsListThreadMessagesOptions({
					path: { threadId: "t" },
				}),
				unifiedThreadOperationsListAllThreadsOptions(),
			],
		});
		return null;
	}
	function Mail() {
		return createElement(
			MailContext.Provider,
			{ value: { ...useMailContext(), resultFolderIndex } },
			createElement(MailFreshnessProvider, {
				accounts,
				// biome-ignore lint/correctness/noChildrenProp: the provider requires children in its props
				children: createElement(OpenThread),
			}),
		);
	}
	const reads = () =>
		http.calls.filter(({ method }) => method === "GET").map(({ path }) => path);
	reportSentUid(1);
	dom.renderApp(createElement(Mail));
	await dom.waitFor(() => reads().length === 2);
	await dom.flush();

	reportSentUid(2);
	await dom.waitFor(() => reads().length > 2);
	await dom.wait(10);

	assert.deepEqual(reads().slice(2), ["/threads/t/messages"]);
});

/**
 * The mail view of one new account. As on the server, the settings name the
 * special folders among those found by the time they are read.
 */
const openNewAccount = async (
	t: TestContext,
	foundBeforeSettings: string[] = [],
) => {
	const accountId = "new";
	let found = foundBeforeSettings;
	const http = mockFetch(({ path }) => {
		if (path === "/sidebar") return makeSidebar([]);
		// Stays open: a test gives its own answers.
		if (path.endsWith("/sync/status")) return new Promise(() => {});
		if (path !== "/config") return { items: [] };
		return makeConfig([
			makeAccount({
				accountId,
				lastSyncAt: Date.now(),
				folderAppointments: (["Inbox", "Archive", "Trash"] as const).map(
					(role) =>
						found.includes(role)
							? { role, mailboxId: role, source: "Flagged" }
							: { role, source: "None" },
				),
			}),
		]);
	});
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
	});
	const swipes: { current: RowSwipes } = { current: {} };
	function List() {
		const swipesOf = useRowSwipes({
			reach: "folder",
			onDeleteMessages: () => {},
			onMoveMessages: async () => {},
		});
		swipes.current = swipesOf({
			id: "message-1",
			accountId,
			mailboxId: "Inbox",
			fromName: "",
			fromEmail: "",
			subject: "",
			snippet: "",
			timeLabel: "",
			isRead: false,
		});
		return null;
	}
	function Mail() {
		const accounts = useQuery(configOptions()).data?.accounts ?? [];
		return createElement(
			MailContext.Provider,
			{ value: { ...useMailContext(), accounts } },
			createElement(MailFreshnessProvider, {
				accounts,
				// biome-ignore lint/correctness/noChildrenProp: the provider requires children in its props
				children: createElement(List),
			}),
		);
	}
	const settingsReads = () => http.to("/config").length;
	const answer = async (folders: string[], uid = 0) => {
		found = folders;
		act(() => {
			dom.queryClient.setQueryData(
				syncOperationsGetSyncStatusQueryKey({ path: { accountId } }),
				{
					accountId,
					syncPhase: "complete",
					syncRequestedAt: Date.now(),
					mailboxes: folders.map((folder) => mailbox(folder, uid, uid)),
				},
			);
		});
		await dom.wait(10);
	};
	dom.renderApp(createElement(Mail));
	await dom.waitFor(() => settingsReads() === 1);
	await dom.wait(10);
	return {
		answer,
		settingsReads,
		swipes: () => ({
			trash: swipes.current.onTrash !== undefined,
			archive: swipes.current.onArchive !== undefined,
		}),
		undoFolder: () =>
			readTrashByAccount(dom.queryClient).get(accountId)?.mailboxId,
	};
};

test("a new account gets its swipes and Undo once its folders are found", async (t) => {
	const { answer, settingsReads, swipes, undoFolder } = await openNewAccount(t);
	await answer([]);
	assert.deepEqual(swipes(), { trash: false, archive: false });
	assert.equal(undoFolder(), undefined);
	assert.equal(settingsReads(), 1, "no folder yet");

	// The server stores the folders a few at a time.
	await answer(["Inbox"]);
	await answer(["Inbox", "Archive", "Trash"]);
	assert.deepEqual(swipes(), { trash: true, archive: true });
	assert.equal(undoFolder(), "Trash");
	assert.equal(settingsReads(), 3, "once per answer with other folders");

	await answer(["Trash", "Inbox", "Archive"]);
	await answer(["Inbox", "Archive", "Trash"], 5);
	assert.equal(settingsReads(), 3, "a quiet round, and new mail");
});

test("folders found between the settings and the first status answer count too", async (t) => {
	const { answer, settingsReads, swipes } = await openNewAccount(t);

	await answer(["Inbox", "Archive", "Trash"]);

	assert.deepEqual(swipes(), { trash: true, archive: true });
	assert.equal(settingsReads(), 2);
});

test("an account whose folders the settings know is not read again", async (t) => {
	const folders = ["Inbox", "Archive", "Trash"];
	const { answer, settingsReads } = await openNewAccount(t, folders);

	await answer(folders);
	await answer(folders);

	assert.equal(settingsReads(), 1);
});
