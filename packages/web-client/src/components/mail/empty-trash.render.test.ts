/**
 * Empty Trash erases the messages its question counted, and nothing else. Driven
 * from the button in the real app, over a server that really loses the mail, so
 * each test reads what is left in Trash.
 */

import "../../test-support/client-router";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { configOperationsGetConfigQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapFolderAppointment } from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	RouterProvider,
} from "@tanstack/react-router";
import { act, createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import { createAppRouter } from "../../router";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	makeAccount,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
} from "../../test-support/fixtures";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";

const ACCOUNT = "acc-1";
const TRASH = "mbx-trash";
const ARCHIVE = "mbx-archive";

/** The server's words for a Trash that nobody confirmed. */
const UNCONFIRMED = {
	code: "folder_role_unresolved",
	details: { role: "Trash", accountId: ACCOUNT, reason: "unconfirmed" },
};

const conflict = (body: Record<string, unknown>): Response =>
	new Response(JSON.stringify({ message: "refused", ...body }), {
		status: 409,
		headers: { "content-type": "application/json" },
	});

let dom: DomHarness | undefined;
let router: AnyRouter;
let http: HttpMock | undefined;
/** What each folder holds on the server. */
let folders: Record<string, string[]> = {};
/** Mail in Trash that the mail server has not moved there yet. */
let arriving: string[] = [];
/** The folder's number, where the server has not counted the folder again. */
let oldNumber: number | undefined;
let source: RemitImapFolderAppointment["source"] = "Appointed";
let trashMailboxId = TRASH;
/** Answers for the server, where a test wants another answer. */
let onCount: () => unknown = () => undefined;
let onErase: () => unknown = () => undefined;
/** Holds the folder roles back after they are read. */
let onRoles: () => unknown = () => undefined;
let whileErasing: () => unknown = () => {};
/** What Trash lists, where that is not what it holds. */
let onList: () => string[] | undefined | Promise<string[]> = () => undefined;

afterEach(() => {
	dom?.close();
	dom = undefined;
	http?.restore();
	http = undefined;
	folders = {};
	arriving = [];
	oldNumber = undefined;
	source = "Appointed";
	trashMailboxId = TRASH;
	onCount = () => undefined;
	onErase = () => undefined;
	onRoles = () => undefined;
	whileErasing = () => {};
	onList = () => undefined;
});

const confirmationOf = (held: string[]) => `${held.length}-${held.join("+")}`;

/** Erases what the confirmation stands for, and everything without one. */
const erase = (confirmation: string | null): unknown => {
	const held = folders[trashMailboxId];
	if (confirmation !== null && confirmation !== confirmationOf(held))
		return conflict({ code: "trash_changed" });
	const agreed = [...held];
	whileErasing();
	folders[trashMailboxId] =
		confirmation === null ? [] : held.filter((id) => !agreed.includes(id));
	return { deletedCount: agreed.length };
};

const respond = async ({ path, url, body, method }: HttpCall) => {
	if (path.endsWith("/config")) {
		const answer = {
			accounts: [
				makeAccount({
					accountId: ACCOUNT,
					folderAppointments: [
						{ role: "Trash", mailboxId: trashMailboxId, source },
					],
				}),
			],
		};
		await onRoles();
		return answer;
	}
	if (path.endsWith("/sidebar"))
		return makeSidebar(
			Object.entries(folders).map(([mailboxId, held]) =>
				makeMailbox({
					mailboxId,
					fullPath: mailboxId === TRASH ? "Prullenbak" : "Archief",
					messageCount:
						mailboxId === TRASH ? (oldNumber ?? held.length) : held.length,
				}),
			),
		);
	if (method === "PUT") {
		trashMailboxId = body?.mailboxId as string;
		source = "Appointed";
		return {};
	}
	if (path.endsWith("/trash")) {
		const answer = await onCount();
		if (answer !== undefined) return answer;
		if (source === "Proposed") return conflict(UNCONFIRMED);
		const held = folders[trashMailboxId];
		return {
			messageCount: held.length,
			arrivingCount: arriving.length,
			confirmation: confirmationOf(held),
		};
	}
	if (path.endsWith("/trash/empty")) {
		const answer = await onErase();
		if (answer !== undefined) return answer;
		return erase(new URL(url, "http://test").searchParams.get("confirmation"));
	}
	const listed = path.match(/\/mailboxes\/([^/]+)\/threads/)?.[1];
	if (listed) {
		const shown = listed === TRASH ? await onList() : undefined;
		return {
			items: (shown ?? folders[listed] ?? []).map((messageId) =>
				makeThreadMessage({
					messageId,
					threadId: `thread-${messageId}`,
					mailboxId: listed,
				}),
			),
		};
	}
	if (path.includes("/system/")) return httpError(404);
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
	http = mockFetch(respond);
	const mounted = createDomHarness();
	dom = mounted;
	router = createAppRouter(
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

const visit = async (mounted: DomHarness, mailboxId: string) => {
	const to: string = `/mail/${mailboxId}`;
	await act(() => router.navigate({ to }));
	await mounted.flush();
};

const trashIsEmpty = (mounted: DomHarness) =>
	mounted.waitFor(() => folders[TRASH].length === 0, "Trash to be empty");

/** The confirmation of every erase that was sent. */
const erases = () =>
	(http?.to("/trash/empty") ?? []).map(({ url }) =>
		new URL(url, "http://test").searchParams.get("confirmation"),
	);

/** An answer that waits until the test gives it. */
const held = () => {
	let answer = (_: unknown) => {};
	const promise = new Promise<unknown>((resolve) => {
		answer = resolve;
	});
	return { promise, answer };
};

describe("Empty Trash", () => {
	it("leaves mail that comes into Trash while it is being emptied", async () => {
		const mounted = await askAbout(["m1", "m2", "m3"]);
		whileErasing = () => folders[TRASH].push("late");
		await press(mounted, "Empty Trash");

		await mounted.waitFor(() => !folders[TRASH].includes("m1"), "the erase");
		assert.deepEqual(folders[TRASH], ["late"]);
	});

	it("asks again with the new number when Trash changed after the question", async () => {
		const mounted = await askAbout(["m1", "m2", "m3"]);
		folders[TRASH].push("late");
		await press(mounted, "Empty Trash");

		await reads(
			mounted,
			"The messages in Trash changed. Empty Trash? 4 messages are erased",
		);
		assert.deepEqual(folders[TRASH], ["m1", "m2", "m3", "late"]);
		await press(mounted, "Empty Trash");
		await reads(mounted, "No messages in Prullenbak");
		assert.deepEqual(folders[TRASH], []);
	});

	it("offers nothing to agree to while it still reads", async () => {
		const { promise, answer } = held();
		onCount = () => promise;
		const mounted = await openTrash(["m1", "m2", "m3"]);
		await reads(mounted, "Counting the messages in Trash…");
		assert.equal(button(mounted, "Empty Trash")?.disabled, true);

		answer(undefined);
		await reads(mounted, "3 messages are erased");
	});

	it("counts again on the next press", async () => {
		const mounted = await askAbout(["m1", "m2"]);
		await press(mounted, "Cancel");
		folders[TRASH].push("m3");
		await press(mounted, "Empty Trash");

		await reads(mounted, "Empty Trash? 3 messages are erased");
		assert.deepEqual(erases(), []);
	});

	it("erases only the same mail on Try again", async () => {
		onErase = () => {
			throw new TypeError("Failed to fetch");
		};
		const mounted = await askAbout(["m1", "m2"]);
		await press(mounted, "Empty Trash");
		await reads(mounted, "Trash may not have been emptied");
		onErase = () => undefined;
		await press(mounted, "Try again");

		await trashIsEmpty(mounted);
		assert.deepEqual(erases(), ["2-m1+m2", "2-m1+m2"]);
	});

	for (const [server, answer] of [
		["does not know the question", () => httpError(404)],
		[
			"answers with a web page",
			() =>
				new Response("<!doctype html>", {
					headers: { "content-type": "text/html" },
				}),
		],
	] as const)
		it(`erases nothing when the server ${server}`, async () => {
			onCount = answer;
			const mounted = await openTrash(["m1", "m2"]);
			await reads(mounted, "Couldn't read which messages are in Trash.");
			assert.doesNotMatch(mounted.text(), /erased from the mail server/);
			assert.deepEqual(erases(), []);

			onCount = () => undefined;
			await press(mounted, "Try again");
			await reads(mounted, "2 messages are erased");
		});

	it("says that nothing was erased when the server refuses the confirmation", async () => {
		onErase = () => httpError(400);
		const mounted = await askAbout(["m1", "m2"]);
		await press(mounted, "Empty Trash");

		await reads(mounted, "Nothing was erased.");
		assert.deepEqual(erases(), ["2-m1+m2"]);
	});

	it("shows the empty list when Trash was emptied elsewhere", async () => {
		const mounted = await askAbout(["m1", "m2"]);
		await press(mounted, "Cancel");
		oldNumber = 2;
		folders[TRASH] = [];
		await press(mounted, "Empty Trash");

		await reads(mounted, "No messages in Prullenbak");
		await mounted.waitFor(() => button(mounted, "Empty Trash") === undefined);
		assert.doesNotMatch(mounted.text(), /There are no messages in Trash/);

		folders[TRASH] = ["later"];
		await mounted.queryClient.invalidateQueries();
		await mounted.waitFor(() => button(mounted, "Empty Trash") !== undefined);
		assert.doesNotMatch(mounted.text(), /There are no messages in Trash/);
	});

	it("shows the empty list when Trash was emptied elsewhere after the question", async () => {
		const mounted = await askAbout(["m1", "m2"]);
		oldNumber = 2;
		folders[TRASH] = [];
		await press(mounted, "Empty Trash");

		await reads(mounted, "No messages in Prullenbak");
		await mounted.waitFor(() => button(mounted, "Empty Trash") === undefined);
		assert.doesNotMatch(mounted.text(), /Nothing was emptied/);
	});

	it("says so when all the mail is still on its way", async () => {
		arriving = ["m3"];
		const mounted = await askAbout(["m1", "m2"]);
		await press(mounted, "Cancel");
		folders[TRASH] = [];
		oldNumber = 1;
		onList = () => ["m3"];
		await press(mounted, "Empty Trash");
		await reads(mounted, "The messages in Trash are still being moved there.");
	});

	it("says how many messages stay because they are still on their way", async () => {
		arriving = ["m3", "m4", "m5"];
		const mounted = await askAbout(["m1", "m2"]);
		await reads(mounted, "3 more are still on their way and stay.");
	});

	it("offers nothing after the erase, while the server has yet to count", async () => {
		const mounted = await askAbout(["m1", "m2"]);
		oldNumber = 2;
		const { promise, answer } = held();
		await press(mounted, "Empty Trash");
		onList = () => promise as Promise<string[]>;
		await mounted.waitFor(() => folders[TRASH].length === 0, "the erase");
		await mounted.flush();
		assert.match(mounted.text(), /Emptying Trash…/);

		answer([]);
		await reads(mounted, "No messages in Prullenbak");
		await mounted.waitFor(() => !mounted.text().includes("Emptying Trash…"));
		assert.equal(button(mounted, "Empty Trash"), undefined);
	});

	it("offers the button at once when the folder before was empty", async () => {
		const mounted = await askAbout(["m1", "m2"]);
		folders[ARCHIVE] = [];
		await visit(mounted, ARCHIVE);
		await reads(mounted, "No messages in Archief");
		mounted.queryClient.removeQueries({ type: "inactive" });
		onList = () => new Promise(() => {});
		await visit(mounted, TRASH);

		await mounted.waitFor(() => button(mounted, "Empty Trash") !== undefined);
	});

	it("reads again on the next press when the folder roles never came", async () => {
		onCount = () => {
			onRoles = () => new Promise(() => {});
			return undefined;
		};
		const mounted = await openTrash(["m1", "m2"]);
		await mounted.waitFor(() => http?.to("/config").length === 2, "the roles");
		await press(mounted, "Cancel");

		onCount = () => undefined;
		onRoles = () => undefined;
		await press(mounted, "Empty Trash");
		await reads(mounted, "2 messages are erased");
	});

	it("offers one way to try again when the folder roles can't be read", async () => {
		const mounted = await askAbout(["m1", "m2"]);
		await press(mounted, "Cancel");
		onRoles = () => {
			throw new TypeError("Failed to fetch");
		};
		await press(mounted, "Empty Trash");

		await reads(mounted, "Couldn't read which messages are in Trash.");
		assert.doesNotMatch(mounted.text(), /Couldn't load your account/);
		onRoles = () => undefined;
		await press(mounted, "Try again");
		await reads(mounted, "2 messages are erased");
	});

	it("still says how it goes after the folder was left", async () => {
		const { promise, answer } = held();
		const mounted = await askAbout(["m1", "m2"]);
		onErase = () => promise;
		await press(mounted, "Empty Trash");
		await reads(mounted, "Emptying Trash… You can leave this folder.");

		await visit(mounted, ARCHIVE);
		assert.doesNotMatch(mounted.text(), /Emptying Trash…/);
		await visit(mounted, TRASH);
		await reads(mounted, "Emptying Trash… You can leave this folder.");

		await visit(mounted, ARCHIVE);
		answer(conflict({ code: "trash_changed" }));
		await mounted.flush();
		await visit(mounted, TRASH);
		await reads(mounted, "The messages in Trash changed after you were asked.");
		await press(mounted, "Ask again");
		await reads(mounted, "Empty Trash? 2 messages are erased");
	});
});

describe("Empty Trash on a folder that nobody confirmed", () => {
	const refuse = async () => {
		source = "Proposed";
		const mounted = await openTrash(["m1", "m2"]);
		await reads(
			mounted,
			"Remit files this account's deleted mail in Prullenbak because of its name",
		);
		assert.doesNotMatch(mounted.text(), /2 messages are erased/);
		await press(mounted, "Confirm the folder");
		return mounted;
	};

	it("has the folder confirmed first, and then asks", async () => {
		const mounted = await refuse();
		await press(mounted, "Set as Trash");

		await reads(mounted, "2 messages are erased");
		assert.deepEqual(erases(), []);
		await press(mounted, "Empty Trash");
		await trashIsEmpty(mounted);
	});

	it("erases nothing in either folder when another one is Trash", async () => {
		const mounted = await refuse();
		const archive = '[aria-label="Set Archief, 1 messages, as Trash"]';
		await mounted.waitFor(() => mounted.query(archive) !== null, "the folder");
		mounted.click(mounted.query(archive) as HTMLElement);
		await press(mounted, "Set as Trash");

		await mounted.waitFor(() => button(mounted, "Empty Trash") === undefined);
		assert.deepEqual(erases(), []);
	});

	it("says why when the server refuses only after the question", async () => {
		const mounted = await askAbout(["m1", "m2"]);
		onErase = () => conflict(UNCONFIRMED);
		await press(mounted, "Empty Trash");

		await reads(mounted, "nobody confirmed it");
		assert.deepEqual(folders[TRASH], ["m1", "m2"]);
	});

	it("asks nothing over a folder that is no longer Trash", async () => {
		const mounted = await askAbout(["m1", "m2"]);
		await press(mounted, "Cancel");
		trashMailboxId = ARCHIVE;
		await press(mounted, "Empty Trash");

		await mounted.waitFor(() => button(mounted, "Empty Trash") === undefined);
		assert.doesNotMatch(mounted.text(), /erased from the mail server/);
	});

	it("does not go by folder roles that were read before the count", async () => {
		const mounted = await askAbout(["m1", "m2"]);
		await press(mounted, "Cancel");
		const { promise, answer } = held();
		onRoles = () => promise;
		void mounted.queryClient.invalidateQueries({
			queryKey: configOperationsGetConfigQueryKey(),
		});
		await mounted.flush();
		onRoles = () => undefined;
		trashMailboxId = ARCHIVE;
		await press(mounted, "Empty Trash");
		await mounted.flush();
		answer(undefined);

		await mounted.waitFor(() => button(mounted, "Empty Trash") === undefined);
		assert.doesNotMatch(mounted.text(), /erased from the mail server/);
	});
});
