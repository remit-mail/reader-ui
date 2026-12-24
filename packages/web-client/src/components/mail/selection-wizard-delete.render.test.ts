/**
 * Deleting ticked mail through the wizard, from the real mailbox list.
 *
 * The wizard reads the list's live selection, and the list drops a row from it
 * the moment a refresh no longer holds that row. Before the commit that decides
 * what is sent. Neither that nor the emptied selection after it may change how
 * far the wizard rewinds when it closes itself.
 */

import "../../test-support/client-router";
import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from "@tanstack/react-router";
import { act, createElement } from "react";
import { MailContext, type MailContextValue } from "../../lib/mail-context";
import { MailFreshnessProvider } from "../../lib/mail-freshness";
import { NetworkError } from "../../lib/network-error";
import { EMPTY_RESULT_FOLDER_INDEX } from "../../lib/result-folder";
import { useOpenThreadPath } from "../../routing";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	makeAccount,
	makeLabel,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
} from "../../test-support/fixtures";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { ComposeProvider } from "../compose/ComposeProvider";
import { CheckAgainProvider } from "./CheckAgainProvider";
import { MailboxPane } from "./MailboxPane";

const BEFORE_PATH = "/mail/archive";
const LIST_PATH = "/mail/inbox";

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
});

/** The layout context the pane reads the search field out of. */
const mailContext: MailContextValue = {
	accounts: [],
	mailboxNameIndex: new Map(),
	accountNameIndex: new Map(),
	resultFolderIndex: EMPTY_RESULT_FOLDER_INDEX,
	searchQuery: "",
	searchInput: "",
	searchOpen: false,
	onCloseSearch: () => undefined,
	onSearchChange: () => undefined,
	onLeaveSearch: () => undefined,
	intelligenceOpen: false,
	onToggleIntelligence: () => undefined,
	onOpenIntelligence: () => undefined,
};

const MailboxRoute = () =>
	createElement(MailboxPane, {
		mailboxId: "inbox",
		thread: useOpenThreadPath(),
		// biome-ignore lint/correctness/noChildrenProp: no JSX in a `.ts` test, and createElement's variadic children do not satisfy a required prop
		children: createElement(MailboxPane.List),
	});

const testRouter = (searchQuery = "", mailboxId = "inbox"): AnyRouter => {
	const rootRoute = createRootRoute({
		component: () =>
			createElement(MailFreshnessProvider, {
				accounts: [],
				// biome-ignore lint/correctness/noChildrenProp: no JSX in a `.ts` test, and createElement's variadic children do not satisfy a required prop
				children: createElement(
					MailContext.Provider,
					{ value: { ...mailContext, searchQuery } },
					createElement(
						ComposeProvider,
						null,
						createElement(CheckAgainProvider, null, createElement(Outlet)),
					),
				),
			}),
	});
	const mailRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: "/mail",
		validateSearch: (search: Record<string, unknown>) => search,
		component: Outlet,
	});
	const mailboxRoute = createRoute({
		getParentRoute: () => mailRoute,
		path: "/$mailboxId",
		component: MailboxRoute,
	});
	return createRouter({
		routeTree: rootRoute.addChildren([mailRoute.addChildren([mailboxRoute])]),
		history: createMemoryHistory({
			initialEntries: [BEFORE_PATH, `/mail/${mailboxId}`],
		}),
	}) as unknown as AnyRouter;
};

const press = (mounted: DomHarness, init: KeyboardEventInit): void =>
	mounted.dispatch(
		mounted.window,
		new mounted.window.KeyboardEvent("keydown", { ...init, bubbles: true }),
	);

const pressInWizard = async (
	mounted: DomHarness,
	label: string,
): Promise<void> => {
	const button = () =>
		mounted
			.queryAll('[role="dialog"] button')
			.find((candidate) => candidate.textContent === label);
	await mounted.waitFor(
		() => button() !== undefined,
		`the wizard to offer ${label}`,
	);
	mounted.click(button() as HTMLElement);
};

/**
 * The list with one message per folder given, `m0` on, all of them ticked, and
 * the wizard open on Delete.
 */
const openDelete = async (
	folders: readonly string[],
	opensOn: string,
	losesAnswer = false,
) => {
	const mail = {
		listed: folders.map((mailboxId, index) =>
			makeThreadMessage({
				messageId: `m${index}`,
				threadId: `thread-${index}`,
				threadMessageId: `tm-${index}`,
				mailboxId,
			}),
		),
	};
	const requests = mockFetch((call) => {
		if (call.path.endsWith("/config"))
			return {
				accounts: [
					makeAccount({
						accountId: "acc-1",
						folderAppointments: [
							{ role: "Trash", mailboxId: "trash", source: "Appointed" },
						],
					}),
				],
			};
		if (call.path.endsWith("/sidebar"))
			return makeSidebar([
				makeMailbox({ mailboxId: "inbox", fullPath: "INBOX" }),
				makeMailbox({ mailboxId: "trash", fullPath: "Trash" }),
			]);
		if (call.path.endsWith("/mailboxes/inbox/threads"))
			return { items: mail.listed };
		if (/\/messages\/m\d$/.test(call.path)) return new Promise(() => {});
		if (call.path.endsWith("/organize/preview"))
			return {
				matchedCount: mail.listed.length,
				messageIds: mail.listed.map(({ messageId }) => messageId),
			};
		if (call.path.endsWith("/messages/delete")) {
			const successCount = mail.listed.length;
			mail.listed = [];
			if (losesAnswer) throw new TypeError("Failed to fetch");
			return { successCount, failureCount: 0 };
		}
		return { items: [] };
	});
	http = requests;
	const router = testRouter();
	await router.load();
	const mounted = createDomHarness({ viewportWidth: 1440 });
	harness = mounted;
	mounted.renderApp(createElement(RouterProvider, { router }));
	await mounted.waitFor(
		() => mounted.query('[role="listbox"]') !== null,
		"the messages to load",
	);
	press(mounted, { key: "a", ctrlKey: true });
	press(mounted, { key: "Delete" });
	await mounted.waitFor(
		() => mounted.text().includes(opensOn),
		`the wizard to open on ${opensOn}`,
	);
	/** Another client moves the message, and the list refreshes. */
	const moveAway = async (messageId: string): Promise<void> => {
		mail.listed = mail.listed.filter((row) => row.messageId !== messageId);
		await act(() => mounted.queryClient.invalidateQueries());
		await mounted.waitFor(
			() => mounted.text().includes("This message"),
			"the moved row to leave the selection",
		);
	};
	return { mounted, router, requests, moveAway };
};

const deleteAndReturn = async (
	mounted: DomHarness,
	router: AnyRouter,
): Promise<void> => {
	await pressInWizard(mounted, "Delete");
	await mounted.waitFor(
		() => mounted.text().includes("No messages in Inbox"),
		"the deleted rows to leave the list",
	);
	await mounted.waitFor(
		() => router.state.location.search.wizard === undefined,
		"the wizard to close",
	);
};

it("closes itself on the list after the deleted rows left it", async () => {
	const { mounted, router } = await openDelete(
		["inbox", "inbox"],
		"Step 1 of 2",
	);

	await deleteAndReturn(mounted, router);

	assert.equal(router.state.location.href, LIST_PATH);
});

it("closes itself on the list when the row in Trash left it during Review", async () => {
	const { mounted, router, moveAway } = await openDelete(
		["inbox", "trash"],
		"Step 1 of 3",
	);
	await pressInWizard(mounted, "Continue");
	await mounted.waitFor(
		() => mounted.text().includes("Step 2 of 3"),
		"Review to open",
	);

	await moveAway("m1");
	await deleteAndReturn(mounted, router);

	assert.equal(router.state.location.href, LIST_PATH);
});

it("deletes only the ticked rows still in the list at the commit", async () => {
	const { mounted, requests, moveAway } = await openDelete(
		["inbox", "inbox"],
		"Step 1 of 2",
	);

	await moveAway("m0");
	await pressInWizard(mounted, "Delete");
	await mounted.waitFor(
		() => requests.to("/messages/delete").length > 0,
		"the delete to be sent",
	);

	assert.deepEqual(requests.to("/messages/delete")[0].body?.messageIds, ["m1"]);
});

it("isn't sure about a delete whose answer is lost, and ends well on Try again", async () => {
	const { mounted, router, requests } = await openDelete(
		["inbox", "inbox"],
		"Step 1 of 2",
		true,
	);
	const listed = () =>
		requests.calls.filter(({ path }) => path.endsWith("/inbox/threads")).length;
	const before = listed();
	await pressInWizard(mounted, "Delete");
	await mounted.waitFor(
		() => mounted.text().includes("some mail may be deleted already"),
		"the wizard to say that it isn't sure",
	);
	assert.doesNotMatch(
		mounted.text(),
		/Nothing has changed|Couldn't|may not have been/,
	);
	await mounted.waitFor(() => listed() > before, "the list to be read again");

	await pressInWizard(mounted, "Try again");
	await mounted.waitFor(
		() => router.state.location.search.wizard === undefined,
		"the wizard to close",
	);
	assert.equal(requests.to("/messages/delete").length, 1);
	assert.deepEqual(requests.to("/messages/move")[0]?.body, {
		messageIds: ["m0", "m1"],
		destinationMailboxId: "trash",
		expectedMailboxId: "inbox",
	});
	assert.equal(router.state.location.href, LIST_PATH);
});

it("knows mail in Trash again when it was picked by its properties", async () => {
	const { mounted, router, requests } = await openDelete(
		["inbox"],
		"Step 1 of 2",
		true,
	);
	const door = mounted
		.queryAll("button")
		.find(({ textContent }) => textContent?.includes("Its properties"));
	mounted.click(door as HTMLElement);
	await pressInWizard(mounted, "Continue");
	await mounted.waitFor(() => requests.to("/organize/preview").length > 0);
	await pressInWizard(mounted, "Continue");
	await mounted.waitFor(() => mounted.text().includes("Step 3 of 4"));
	await pressInWizard(mounted, "Delete");
	await pressInWizard(mounted, "Try again");
	await mounted.waitFor(
		() => router.state.location.search.wizard === undefined,
		"the wizard to close",
	);
	assert.equal(requests.to("/messages/delete").length, 1);
	assert.deepEqual(requests.to("/messages/move")[0]?.body, {
		messageIds: ["m0"],
		destinationMailboxId: "trash",
	});
});

/**
 * Starts selecting all 1,200 messages of a search the server counts to 1,000.
 * `readOn` holds what comes after the first page, and `loadMore` the second page of
 * the list itself, which then never gets a third.
 */
const countWholeSearch = async (
	respond: (body: { messageIds: string[] }) => unknown,
	mailboxId = "inbox",
	readOn: Promise<void> = Promise.resolve(),
	loadMore: Promise<void> = new Promise(() => {}),
) => {
	const matching = Array.from({ length: 1200 }, (_, index) => `m${index}`);
	const requests = mockFetch(async (call) => {
		if (call.path.endsWith("/config"))
			return {
				accounts: [
					makeAccount({
						accountId: "acc-1",
						folderAppointments: [
							{ role: "Trash", mailboxId: "trash", source: "Appointed" },
						],
					}),
				],
			};
		if (call.path.endsWith("/sidebar"))
			return makeSidebar(
				[
					makeMailbox({ mailboxId: "inbox", fullPath: "INBOX" }),
					makeMailbox({ mailboxId: "trash", fullPath: "Trash" }),
					makeMailbox({ mailboxId: "receipts", fullPath: "Receipts" }),
				],
				[makeLabel({ labelId: "lbl-1", name: "Projects" })],
			);
		if (call.path.endsWith("/threads/search")) {
			const query = new URL(call.url, "http://test").searchParams;
			if (query.get("results") === "false") return { count: 1000 };
			const from = Number(query.get("continuationToken") ?? 0);
			const limit = Number(query.get("limit"));
			if (from > 0) await (limit === 500 ? readOn : loadMore);
			if (from > limit && limit < 500) await new Promise(() => {});
			const to = from + limit;
			return {
				count: 1000,
				items: matching.slice(from, to).map((messageId) =>
					makeThreadMessage({
						messageId,
						threadId: `thread-${messageId}`,
						threadMessageId: `tm-${messageId}`,
						mailboxId,
					}),
				),
				continuationToken: to < matching.length ? String(to) : undefined,
			};
		}
		if (call.path.endsWith("/rescan")) return new Promise(() => {});
		if (/\/messages\/(delete|move|labels)$/.test(call.path))
			return respond(call.body as { messageIds: string[] });
		return { items: [] };
	});
	http = requests;
	const router = testRouter("npm", mailboxId);
	await router.load();
	const mounted = createDomHarness({ viewportWidth: 1440 });
	harness = mounted;
	mounted.renderApp(createElement(RouterProvider, { router }));
	await mounted.waitFor(
		() => mounted.query('[role="listbox"]') !== null,
		"the messages to load",
	);
	press(mounted, { key: "a", ctrlKey: true });
	const selectAll = () =>
		mounted
			.queryAll("button")
			.find(({ textContent }) =>
				textContent?.includes('Select all matching "npm"'),
			);
	await mounted.waitFor(() => selectAll() !== undefined, "the whole search");
	mounted.click(selectAll() as HTMLElement);
	return { mounted, router, requests, matching };
};

const selectWholeSearch = async (
	...args: Parameters<typeof countWholeSearch>
) => {
	const search = await countWholeSearch(...args);
	const { mounted } = search;
	await mounted.waitFor(
		() => mounted.text().includes('All 1,200 matching "npm" selected'),
		"every match to be read",
	);
	return search;
};

/** Selects the whole search, and opens the wizard on Delete. */
const openSearchDelete = async (
	respond: (body: { messageIds: string[] }) => object,
) => {
	const search = await selectWholeSearch(respond);
	const { mounted } = search;
	press(mounted, { key: "Delete" });
	await pressInWizard(mounted, "Continue");
	await mounted.waitFor(
		() => mounted.text().includes('Delete all 1,200 messages matching "npm"'),
		"the question",
	);
	return search;
};

const ACCEPTED = { successCount: 0, failureCount: 0 };

/** Selects the whole search, unticks its first message and presses a verb. */
const untickAndPress = async (
	label: string,
	...args: Parameters<typeof countWholeSearch>
) => {
	const search = await selectWholeSearch(...args);
	const { mounted } = search;
	press(mounted, { key: "j" });
	press(mounted, { key: "x" });
	await mounted.waitFor(
		() => mounted.text().includes("49 messages selected"),
		"the ticked rows",
	);
	mounted.click(mounted.byLabel(label));
	await mounted.waitFor(
		() => mounted.text().includes("These 49 messages"),
		"the question",
	);
	return search;
};

/** The messages every call to a bulk endpoint carried, in order. */
const sentTo = (requests: HttpMock, path: string) =>
	requests.to(path).flatMap(({ body }) => body?.messageIds);

const TICKED = Array.from({ length: 49 }, (_, index) => `m${index + 1}`);
const DELETE = "Move selected messages to Trash";

it("leaves an unticked message of a whole search out of a delete in Trash", async () => {
	const { mounted, requests } = await untickAndPress(
		DELETE,
		() => ACCEPTED,
		"trash",
	);
	await pressInWizard(mounted, "Continue");
	await pressInWizard(mounted, "Delete");
	await mounted.waitFor(() =>
		mounted.text().includes("Permanently delete 49 messages?"),
	);
	mounted.click(mounted.byText("button", "Delete permanently"));
	await mounted.waitFor(() => requests.to("/messages/delete").length > 0);
	assert.deepEqual(sentTo(requests, "/messages/delete"), TICKED);
});

it("leaves an unticked message of a whole search out of a move", async () => {
	const { mounted, requests } = await untickAndPress(
		"Move selected messages",
		() => ACCEPTED,
	);
	await pressInWizard(mounted, "Continue");
	const receipts = () =>
		mounted
			.queryAll('[role="treeitem"]')
			.find(({ textContent }) => textContent?.includes("Receipts"));
	await mounted.waitFor(() => receipts() !== undefined, "the folders");
	mounted.click(receipts() as HTMLElement);
	await pressInWizard(mounted, "Move");
	await mounted.waitFor(() => requests.to("/messages/move").length > 0);
	assert.deepEqual(sentTo(requests, "/messages/move"), TICKED);
});

it("takes one message out of a whole search whose later rows loaded since", async () => {
	let loadMore = () => {};
	const { mounted, requests } = await selectWholeSearch(
		() => ACCEPTED,
		undefined,
		undefined,
		new Promise((resolve) => {
			loadMore = resolve;
		}),
	);
	press(mounted, { key: "a", ctrlKey: true });
	await act(async () => loadMore());
	await mounted.waitFor(
		() =>
			requests
				.to("/threads/search")
				.some(({ url }) => /continuationToken=100\b/.test(url)),
		"the list to show its second page and ask for a third",
	);
	assert.match(mounted.text(), /All 1,200 matching "npm" selected/);

	press(mounted, { key: "j" });
	press(mounted, { key: "x" });
	await mounted.waitFor(() => mounted.text().includes("99 messages selected"));
});

const pressInMenu = async (
	mounted: DomHarness,
	...labels: string[]
): Promise<void> => {
	if (!mounted.query('[role="menu"]'))
		mounted.click(mounted.byLabel("More actions"));
	for (const label of labels) {
		const item = () =>
			mounted
				.queryAll('[role="menuitem"]')
				.find(({ textContent }) => textContent === label);
		await mounted.waitFor(() => item() !== undefined, `the menu's ${label}`);
		mounted.click(item() as HTMLElement);
	}
};

it("labels every message of a whole search, says so when an answer is lost, and then only the ticked rows", async () => {
	let losesAnswer = true;
	let answersLabel: object = ACCEPTED;
	const { mounted, requests, matching } = await selectWholeSearch(() => {
		if (losesAnswer && requests.to("/messages/labels").length === 3)
			throw new NetworkError(new TypeError("Failed to fetch"));
		return answersLabel;
	});
	await pressInMenu(mounted, "Apply label", "Projects");
	await mounted.waitFor(
		() => mounted.text().includes("Stopped after 200"),
		"the run to say how far it got",
	);
	assert.match(mounted.text(), /some messages may not have been labelled/);
	assert.match(mounted.text(), /Remit got no answer\./);

	losesAnswer = false;
	assert.match(mounted.text(), /All 1,200 matching "npm" selected/);
	await pressInMenu(mounted, "Apply label", "Projects");
	await mounted.waitFor(() => requests.to("/messages/labels").length === 15);
	assert.deepEqual(sentTo(requests, "/messages/labels").slice(300), matching);
	await mounted.waitFor(() => !mounted.text().includes("Labelling"));
	press(mounted, { key: "j" });
	press(mounted, { key: "x" });
	await mounted.waitFor(() => mounted.text().includes("49 messages selected"));
	answersLabel = new Promise(() => {});
	await pressInMenu(mounted, "Apply label", "Projects");
	await mounted.waitFor(() => requests.to("/messages/labels").length === 16);
	assert.doesNotMatch(mounted.text(), /Labelling/);
	mounted.click(mounted.byLabel("Cancel selection"));
	await mounted.waitFor(() => !mounted.text().includes("selected"));
	assert.doesNotMatch(mounted.text(), /Stopped after 0/);
	assert.deepEqual(sentTo(requests, "/messages/labels").slice(1500), TICKED);
	for (const { body } of requests.to("/messages/labels")) {
		assert.equal(body?.labelId, "lbl-1");
		assert.equal(body?.action, "Apply");
	}
});

it("offers Check again for ticked rows, and not for a whole search", async () => {
	const { mounted } = await selectWholeSearch(() => ACCEPTED);
	await pressInMenu(mounted, "Apply label");
	assert.doesNotMatch(mounted.text(), /Check again/);
	await pressInMenu(mounted, "Projects");
	await mounted.waitFor(() => !mounted.text().includes("Labelling"));
	press(mounted, { key: "j" });
	press(mounted, { key: "x" });
	await mounted.waitFor(() => mounted.text().includes("49 messages selected"));
	await pressInMenu(mounted, "Check again");
});

it("leaves an unticked message out when a stopped delete goes on", async () => {
	let abort = () => {};
	const { mounted, requests } = await untickAndPress(
		DELETE,
		({ messageIds }) =>
			requests.to("/messages/move").length > 0
				? { successCount: messageIds.length, failureCount: 0 }
				: new Promise((_, reject) => {
						abort = () => reject(new DOMException("Stopped", "AbortError"));
					}),
	);
	await pressInWizard(mounted, "Delete");
	await mounted.waitFor(() => requests.to("/messages/delete").length > 0);
	await pressInWizard(mounted, "Stop the run");
	await act(async () => abort());
	await pressInWizard(mounted, "Retry 49");
	await mounted.waitFor(() => requests.to("/messages/move").length > 0);
	assert.deepEqual(sentTo(requests, "/messages/move"), TICKED);
});

it("selects nothing when a search is read to its end during a delete of its ticked rows", async () => {
	let readOn = () => {};
	let accept = () => {};
	const { mounted, router, requests } = await countWholeSearch(
		() =>
			new Promise((resolve) => {
				accept = () => resolve(ACCEPTED);
			}),
		"inbox",
		new Promise((resolve) => {
			readOn = resolve;
		}),
	);
	await mounted.waitFor(() => mounted.text().includes("500 so far"));
	press(mounted, { key: "Delete" });
	await pressInWizard(mounted, "Delete");
	await pressInWizard(mounted, "Close");
	await mounted.waitFor(
		() => router.state.location.search.wizard === undefined,
		"the wizard to close",
	);
	await act(async () => readOn());
	await mounted.waitFor(
		() =>
			requests
				.to("/threads/search")
				.some(({ url }) => url.includes("continuationToken=1000")),
		"the last page of the search to be asked for",
	);
	await act(async () => accept());
	await mounted.waitFor(() => !mounted.text().includes("Deleting"));
	assert.doesNotMatch(mounted.text(), /1,200/);
});

it("asks about every message of a search the server counts to 1,000, and moves those", async () => {
	const { mounted, router, requests, matching } = await openSearchDelete(
		({ messageIds }) => {
			// Mail that comes in once the question was asked.
			if (!matching.includes("late")) matching.unshift("late");
			return { successCount: messageIds.length, failureCount: 0 };
		},
	);
	const asked = [...matching];
	assert.doesNotMatch(mounted.text(), /1,000/);
	await pressInWizard(mounted, "Delete");
	await mounted.waitFor(
		() => router.state.location.search.wizard === undefined,
		"the wizard to close",
	);
	const sent = requests.to("/messages/delete").map(({ body }) => body);
	assert.deepEqual(
		sent.flatMap((body) => body?.messageIds),
		asked,
	);
	for (const body of sent) {
		assert.equal(body?.permanent, false);
		assert.equal(body?.expectedMailboxId, "inbox");
	}
});
