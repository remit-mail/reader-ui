import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { RemitImapFolderAppointment } from "@remit/api-http-client/types.gen.ts";
import { makeAccount } from "../test-support/fixtures";
import type { TrashResolution } from "./format";
import { type RowSwipeInput, rowSwipeVerdict } from "./row-swipes";

const folder = (
	role: RemitImapFolderAppointment["role"],
	mailboxId: string,
): RemitImapFolderAppointment => ({ role, mailboxId, source: "Appointed" });

const folders = [
	folder("Inbox", "inbox"),
	folder("Drafts", "drafts"),
	folder("Sent", "sent"),
	folder("Junk", "spam"),
	folder("Trash", "trash"),
	folder("Archive", "archive"),
];

const verdict = (
	mailboxId: string,
	{
		folderAppointments = folders,
		trash = { mailboxId: "trash", source: "Appointed" },
		...input
	}: Partial<RowSwipeInput> & {
		folderAppointments?: RemitImapFolderAppointment[];
		trash?: TrashResolution;
	} = {},
) =>
	rowSwipeVerdict({
		row: { accountId: "acc-1", mailboxId },
		accounts: [
			makeAccount({ accountId: "acc-1", folderAppointments, lastSyncAt: 1 }),
		],
		folders: [{ mailboxId: "trash", fullPath: "Trash", specialUse: ["Trash"] }],
		reach: "folder",
		trashByAccount: new Map([["acc-1", trash]]),
		hasAppointments: true,
		isError: false,
		...input,
	});

describe("swiping to Trash", () => {
	it("works in every folder a delete moves mail out of", () => {
		for (const mailboxId of ["inbox", "receipts", "sent", "spam", "archive"])
			assert.equal(verdict(mailboxId).trashes, true, mailboxId);
	});

	it("is off where the delete would erase, ask or be refused", () => {
		const off: Record<string, ReturnType<typeof verdict>> = {
			permanent: verdict("trash"),
			unconfirmed: verdict("trash", {
				trash: { mailboxId: "trash", source: "Proposed" },
			}),
			noTrash: verdict("inbox", {
				trash: { mailboxId: undefined, source: "None" },
			}),
			staleTrash: verdict("inbox", {
				trash: { mailboxId: undefined, source: "Stale" },
			}),
			unknown: verdict("inbox", { hasAppointments: false }),
			unavailable: verdict("inbox", { isError: true }),
		};
		for (const [outcome, { trashes }] of Object.entries(off))
			assert.equal(trashes, false, outcome);
	});

	it("works before the settings know the folders of a new account", () => {
		const unread: Parameters<typeof verdict>[1] = {
			accounts: [makeAccount({ accountId: "acc-1" })],
			trash: { mailboxId: undefined, source: "None" },
		};
		assert.equal(verdict("inbox", unread).trashes, true);
		assert.equal(
			verdict("inbox", { ...unread, reach: "search" }).trashes,
			false,
		);
	});

	it("is off for a draft, whichever list shows it", () => {
		assert.equal(verdict("drafts", { reach: "search" }).trashes, false);
	});
});

describe("in a list that holds mail from every folder", () => {
	it("moves to a Trash folder only when the server leaves it out of the list", () => {
		const trashes = (fullPath: string, specialUse?: ["Trash"]) =>
			(["folder", "starred", "search"] as const).filter(
				(reach) =>
					verdict("inbox", {
						reach,
						folders: [{ mailboxId: "trash", fullPath, specialUse }],
					}).trashes,
			);
		assert.deepEqual(trashes("Bin", ["Trash"]), [
			"folder",
			"starred",
			"search",
		]);
		assert.deepEqual(trashes("[Gmail]/Trash"), ["folder", "search"]);
		assert.deepEqual(trashes("Bin"), ["folder"]);
	});
});

describe("swiping to Archive", () => {
	it("works in the inbox and in ordinary folders only", () => {
		for (const mailboxId of ["inbox", "receipts"])
			assert.equal(verdict(mailboxId).archiveMailboxId, "archive", mailboxId);
		for (const mailboxId of ["drafts", "sent", "spam", "trash", "archive"])
			assert.equal(verdict(mailboxId).archiveMailboxId, undefined, mailboxId);
	});

	it("is off in Starred, labels and searches, and without an Archive folder", () => {
		for (const reach of ["starred", "search"] as const)
			assert.equal(verdict("inbox", { reach }).archiveMailboxId, undefined);
		assert.equal(
			verdict("inbox", { folderAppointments: folders.slice(0, -1) })
				.archiveMailboxId,
			undefined,
		);
	});
});
