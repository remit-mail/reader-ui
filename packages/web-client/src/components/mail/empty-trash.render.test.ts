/**
 * Empty Trash erases the messages its question counted, and nothing else. Driven
 * from the button in the real app, over a server that really loses the mail, so
 * each test reads what is left in Trash.
 */

import "../../test-support/client-router";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { RemitImapFolderAppointment } from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	RouterProvider,
} from "@tanstack/react-router";
import { createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import { createAppRouter } from "../../router";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	makeAccount,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
} from "../../test-support/fixtures";
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";

const ACCOUNT = "acc-1";
const TRASH = "mbx-trash";
const ARCHIVE = "mbx-archive";

let dom: DomHarness | undefined;
let http: HttpMock | undefined;
/** What each folder holds on the server. */
let folders: Record<string, string[]> = {};
let source: RemitImapFolderAppointment["source"] = "Appointed";
let trashMailboxId: string | undefined = TRASH;
/** Runs after each part of the list is read. */
let onRead = () => {};
let readFails = false;
/** Answers a delete instead of doing it. */
let onDelete: (call: number) => unknown = () => undefined;

afterEach(() => {
	dom?.close();
	dom = undefined;
	http?.restore();
	http = undefined;
	folders = {};
	source = "Appointed";
	trashMailboxId = TRASH;
	onRead = () => {};
	readFails = false;
	onDelete = () => undefined;
});

const PAGE = 2;

const respond = (
	path: string,
	url: string,
	body: Record<string, unknown> | undefined,
	method: string,
): unknown => {
	if (path.endsWith("/config"))
		return {
			accounts: [
				makeAccount({
					accountId: ACCOUNT,
					folderAppointments: [
						{ role: "Trash", mailboxId: trashMailboxId, source },
					],
				}),
			],
		};
	if (path.endsWith("/sidebar"))
		return makeSidebar(
			Object.entries(folders).map(([mailboxId, held]) =>
				makeMailbox({
					mailboxId,
					fullPath: mailboxId === TRASH ? "Prullenbak" : "Archief",
					messageCount: held.length,
				}),
			),
		);
	if (method === "PUT") {
		trashMailboxId = body?.mailboxId as string;
		source = "Appointed";
		return {};
	}
	const listed = path.match(/\/mailboxes\/([^/]+)\/threads/);
	if (listed) {
		if (readFails) return httpError(503);
		const params = new URL(url, "http://test").searchParams;
		const held = folders[listed[1]] ?? [];
		const after = params.get("continuationToken");
		const at = after === null ? 0 : held.indexOf(after) + 1;
		const page = held.slice(at, at + PAGE);
		// The list on screen shows its first part and offers no more.
		const forErase = params.get("limit") === "500";
		const next = forErase && at + PAGE < held.length ? page.at(-1) : undefined;
		if (forErase) onRead();
		return {
			items: page.map((messageId) =>
				makeThreadMessage({
					messageId,
					threadId: `thread-${messageId}`,
					mailboxId: listed[1],
				}),
			),
			continuationToken: next,
		};
	}
	if (path.endsWith("/messages/delete")) {
		const answer = onDelete(http?.to("/messages/delete").length ?? 0);
		if (answer !== undefined) return answer;
		const { messageIds, permanent, expectedMailboxId } = body as {
			messageIds: string[];
			permanent: boolean;
			expectedMailboxId: string;
		};
		assert.equal(permanent, true);
		const held = folders[expectedMailboxId];
		folders[expectedMailboxId] = held.filter((id) => !messageIds.includes(id));
		const successCount = held.length - folders[expectedMailboxId].length;
		return { successCount, failureCount: messageIds.length - successCount };
	}
	if (path.includes("/system/")) return httpError(404);
	// The server's own operation erases what is in Trash when its worker runs.
	if (path.endsWith("/trash/empty")) {
		folders[TRASH] = [];
		return { deletedCount: 0 };
	}
	return { items: [] };
};

const button = (mounted: DomHarness, label: string) =>
	mounted
		.queryAll<HTMLButtonElement>("button")
		.find((one) => one.textContent?.trim() === label);

const press = async (mounted: DomHarness, label: string): Promise<void> => {
	await mounted.waitFor(
		() => button(mounted, label)?.disabled === false,
		`a "${label}" button`,
	);
	mounted.click(button(mounted, label) as HTMLElement);
};

const reads = (mounted: DomHarness, text: string) =>
	mounted.waitFor(() => mounted.text().includes(text), `"${text}"`, 5_000);

const openTrash = async (held: string[]): Promise<DomHarness> => {
	folders = { [TRASH]: held, [ARCHIVE]: ["kept"] };
	http = mockFetch((call) =>
		respond(call.path, call.url, call.body, call.method),
	);
	const mounted = createDomHarness();
	dom = mounted;
	const router = createAppRouter(
		mounted.queryClient,
		noopTelemetry,
		createMemoryHistory({ initialEntries: [`/mail/${TRASH}`] }),
	) as unknown as AnyRouter;
	mounted.renderApp(createElement(RouterProvider, { router }));
	await press(mounted, "Empty Trash");
	return mounted;
};

const askAbout = async (held: string[]): Promise<DomHarness> => {
	const mounted = await openTrash(held);
	await reads(
		mounted,
		`Empty Trash? ${held.length} messages are erased from the mail server and cannot be restored.`,
	);
	return mounted;
};

const trashHolds = (mounted: DomHarness, held: string[]) =>
	mounted.waitFor(
		() => JSON.stringify(folders[TRASH]) === JSON.stringify(held),
		`Trash to hold ${held}, not ${folders[TRASH]}`,
	);

const deletes = () => http?.to("/messages/delete") ?? [];

describe("Empty Trash", () => {
	it("leaves mail that comes into Trash after the question", async () => {
		const mounted = await askAbout(["m1", "m2", "m3"]);
		folders[TRASH].push("late");
		await press(mounted, "Empty Trash");

		await mounted.waitFor(() => !folders[TRASH].includes("m1"), "the erase");
		assert.deepEqual(folders[TRASH], ["late"]);
	});

	it("asks nothing and erases nothing while it still reads", async () => {
		const mounted = await openTrash(["m1", "m2", "m3"]);

		assert.match(mounted.text(), /Reading the messages in Trash…/);
		assert.equal(button(mounted, "Empty Trash")?.disabled, true);
		await reads(mounted, "3 messages are erased");
	});

	it("counts again on the next press", async () => {
		const mounted = await askAbout(["m1", "m2"]);
		await press(mounted, "Cancel");
		folders[TRASH].push("m3");
		await press(mounted, "Empty Trash");

		await reads(mounted, "3 messages are erased");
		assert.equal(deletes().length, 0);
	});

	it("erases only the rest of the same mail on Try again", async () => {
		const held = Array.from({ length: 150 }, (_, at) => `m${at}`);
		onDelete = (call) => {
			if (call === 2) throw new TypeError("Failed to fetch");
		};
		const mounted = await askAbout(held);
		await press(mounted, "Empty Trash");
		await reads(mounted, "some messages may not have been deleted");
		folders[TRASH].push("late");
		await press(mounted, "Try again");

		await trashHolds(mounted, ["late"]);
		assert.deepEqual(
			deletes().map((call) => call.body?.messageIds),
			[held.slice(0, 100), held.slice(100), held.slice(100)],
		);
	});

	it("offers Try again for mail that is still on its way into Trash", async () => {
		onDelete = (call) =>
			call === 1
				? new Response(
						JSON.stringify({
							status: 409,
							message: "not settled",
							code: "message_placement_unsettled",
							details: { messageId: "m1", reason: "in_flight" },
						}),
						{ status: 409, headers: { "content-type": "application/json" } },
					)
				: undefined;
		const mounted = await askAbout(["m1", "m2"]);
		await press(mounted, "Empty Trash");
		await reads(mounted, "Couldn't delete 2 messages yet");
		await press(mounted, "Try again");

		await trashHolds(mounted, []);
	});

	it("erases nothing when the list can't be read to its end", async () => {
		onRead = () => {
			readFails = true;
		};
		const mounted = await openTrash(["m1", "m2", "m3"]);
		await reads(mounted, "Couldn't read which messages are in Trash.");
		assert.doesNotMatch(mounted.text(), /erased from the mail server/);

		readFails = false;
		onRead = () => {};
		await press(mounted, "Try again");
		await reads(mounted, "3 messages are erased");
		assert.equal(deletes().length, 0);
	});

	it("says so when Trash holds nothing by now", async () => {
		const mounted = await openTrash(["m1"]);
		await press(mounted, "Cancel");
		folders[TRASH] = [];
		await press(mounted, "Empty Trash");

		await reads(mounted, "There are no messages in Trash.");
		assert.equal(deletes().length, 0);
	});
});

describe("Empty Trash on a folder that nobody confirmed", () => {
	const refuse = async () => {
		const mounted = await openTrash(["m1", "m2"]);
		await reads(mounted, "nobody confirmed it");
		assert.doesNotMatch(mounted.text(), /2 messages are erased/);
		await press(mounted, "Confirm the folder");
		return mounted;
	};

	it("has the folder confirmed first, and then asks", async () => {
		source = "Proposed";
		const mounted = await refuse();
		await press(mounted, "Set as Trash");

		await reads(mounted, "2 messages are erased");
		assert.equal(deletes().length, 0);
		await press(mounted, "Empty Trash");
		await trashHolds(mounted, []);
	});

	it("erases nothing in either folder when another one is Trash", async () => {
		source = "Proposed";
		const mounted = await refuse();
		const archive = '[aria-label="Set Archief, 1 messages, as Trash"]';
		await mounted.waitFor(() => mounted.query(archive) !== null, "the folder");
		mounted.click(mounted.query(archive) as HTMLElement);
		await press(mounted, "Set as Trash");

		await mounted.waitFor(() => button(mounted, "Empty Trash") === undefined);
		assert.equal(deletes().length, 0);
	});

	it("goes by the server's answer, not by what the app read before", async () => {
		const mounted = await askAbout(["m1", "m2"]);
		await press(mounted, "Cancel");
		source = "Proposed";
		await press(mounted, "Empty Trash");

		await reads(mounted, "nobody confirmed it");
		assert.equal(button(mounted, "Cancel"), undefined);
	});

	it("still says why when no folder is Trash any more", async () => {
		const mounted = await askAbout(["m1", "m2"]);
		await press(mounted, "Cancel");
		source = "None";
		trashMailboxId = undefined;
		await press(mounted, "Empty Trash");

		await reads(mounted, "No folder on this account is set as Trash.");
		assert.equal(deletes().length, 0);
	});
});
