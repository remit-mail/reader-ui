/**
 * Deleting ticked mail through the wizard, from the real mailbox list.
 *
 * The wizard reads the list's live selection, and the list drops a row from it
 * the moment a refresh no longer holds that row. Before the commit that decides
 * what is sent. After it, the emptied selection must not change how far Done
 * rewinds.
 */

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
import { EMPTY_RESULT_FOLDER_INDEX } from "../../lib/result-folder";
import { useOpenThreadPath } from "../../routing";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	makeAccount,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
} from "../../test-support/fixtures";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { ComposeProvider } from "../compose/ComposeProvider";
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

// The router reads `self` at construction; the shared jsdom globals stop at
// `window`.
(globalThis as { self?: typeof globalThis }).self ??= globalThis;

/** The layout context the pane reads the search field out of. */
const mailContext: MailContextValue = {
	accounts: [],
	mailboxNameIndex: new Map(),
	accountNameIndex: new Map(),
	resultFolderIndex: EMPTY_RESULT_FOLDER_INDEX,
	searchQuery: "",
	searchInput: "",
	searchViewKey: "list",
	onSearchChange: () => undefined,
	onSearchClear: () => undefined,
	onSearchClearQuery: () => undefined,
	intelligenceOpen: false,
	onToggleIntelligence: () => undefined,
	onRaiseIntelligence: () => undefined,
};

const MailboxRoute = () =>
	createElement(MailboxPane, {
		mailboxId: "inbox",
		thread: useOpenThreadPath(),
		// biome-ignore lint/correctness/noChildrenProp: no JSX in a `.ts` test, and createElement's variadic children do not satisfy a required prop
		children: createElement(MailboxPane.List),
	});

const testRouter = (): AnyRouter => {
	const rootRoute = createRootRoute({
		component: () =>
			createElement(MailFreshnessProvider, {
				accounts: [],
				// biome-ignore lint/correctness/noChildrenProp: no JSX in a `.ts` test, and createElement's variadic children do not satisfy a required prop
				children: createElement(
					MailContext.Provider,
					{ value: mailContext },
					createElement(ComposeProvider, null, createElement(Outlet)),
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
		history: createMemoryHistory({ initialEntries: [BEFORE_PATH, LIST_PATH] }),
	}) as unknown as AnyRouter;
};

const press = (mounted: DomHarness, init: KeyboardEventInit): void =>
	mounted.dispatch(
		mounted.window,
		new mounted.window.KeyboardEvent("keydown", { ...init, bubbles: true }),
	);

const pressInWizard = (mounted: DomHarness, label: string): void =>
	mounted.click(mounted.byText('[role="dialog"] button', label));

/** The Inbox with two messages, both ticked, and the wizard open on Delete. */
const openDelete = async () => {
	const mail = {
		listed: ["m0", "m1"].map((messageId) =>
			makeThreadMessage({
				messageId,
				threadId: `thread-${messageId}`,
				mailboxId: "inbox",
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
		if (call.path.endsWith("/messages/delete")) {
			const successCount = mail.listed.length;
			mail.listed = [];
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
		() => mounted.text().includes("Step 1 of 2"),
		"the wizard to open without a review step",
	);
	return { mounted, router, requests, mail };
};

it("returns to the list on Done after the deleted rows left it", async () => {
	const { mounted, router } = await openDelete();

	pressInWizard(mounted, "Delete");
	await mounted.waitFor(
		() => mounted.text().includes("No messages in Inbox"),
		"the deleted rows to leave the list",
	);
	pressInWizard(mounted, "Done");
	await mounted.waitFor(
		() => router.state.location.search.wizard === undefined,
		"the wizard to close",
	);

	assert.equal(router.state.location.href, LIST_PATH);
});

it("deletes only the ticked rows still in the list at the commit", async () => {
	const { mounted, requests, mail } = await openDelete();

	mail.listed = mail.listed.filter((row) => row.messageId === "m1");
	await act(() => mounted.queryClient.invalidateQueries());
	await mounted.waitFor(
		() => mounted.text().includes("These 1 messages"),
		"the moved row to leave the selection",
	);
	pressInWizard(mounted, "Delete");
	await mounted.waitFor(
		() => requests.to("/messages/delete").length > 0,
		"the delete to be sent",
	);

	assert.deepEqual(requests.to("/messages/delete")[0].body?.messageIds, ["m1"]);
});
