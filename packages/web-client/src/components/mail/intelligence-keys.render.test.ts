/**
 * `i` and `b` open the intelligence panel for the open message, on desktop and
 * on a phone, and `i` puts it away again although the panel holds the keyboard.
 */

import assert from "node:assert/strict";
import { register } from "node:module";
import { afterEach, describe, it } from "node:test";
import type { AnyRouter } from "@tanstack/react-router";
import { createElement, Fragment, type ReactNode } from "react";
import type { MailContextValue } from "../../lib/mail-context";
import type { DomHarness, DomOptions } from "../../test-support/dom";
import { makeThreadMessage } from "../../test-support/fixtures";
import { type HttpMock, mockFetch } from "../../test-support/http";
import {
	describedMessage,
	intelligenceDrawer,
	MESSAGE_ID,
	settle,
	THREAD_ID,
} from "../../test-support/intelligence-surface";

// The hook only reaches imports made after it, so whatever imports the router
// is imported below.
register("../../../test-support/router-browser-loader.mjs", import.meta.url);
// The router reads `self` at construction; the shared jsdom globals stop at
// `window`.
(globalThis as { self?: typeof globalThis }).self ??= globalThis;
globalThis.scrollTo = () => {};
globalThis.ResizeObserver = class {
	observe() {}
	unobserve() {}
	disconnect() {}
};
const {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} = await import("@tanstack/react-router");
const { MailContext } = await import("../../lib/mail-context");
const { EMPTY_RESULT_FOLDER_INDEX } = await import("../../lib/result-folder");
const { useOpenPanel, useOpenThreadPath, useSetOpenPanel } = await import(
	"../../routing"
);
const { createDomHarness } = await import("../../test-support/dom");
const { ComposeProvider } = await import("../compose/ComposeProvider");
const { MailboxPane } = await import("./MailboxPane");

const MAILBOX_ID = "mailbox-1";
const MESSAGE_PATH = `/mail/${MAILBOX_ID}/${THREAD_ID}/${MESSAGE_ID}`;

const row = makeThreadMessage({
	messageId: MESSAGE_ID,
	threadId: THREAD_ID,
	subject: "Your parcel could not be delivered",
	fromName: "Mondial Relay",
	fromEmail: "delivery.notice@gmail.example",
});

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
});

/** The binding `routes/mail.tsx` makes between the address and the panel. */
function MailLayout({ children }: { children: ReactNode }) {
	const intelligenceOpen = useOpenPanel() === "intelligence";
	const setOpenPanel = useSetOpenPanel();

	const value: MailContextValue = {
		accounts: [],
		mailboxNameIndex: new Map(),
		accountNameIndex: new Map(),
		resultFolderIndex: EMPTY_RESULT_FOLDER_INDEX,
		searchQuery: "",
		searchInput: "",
		searchViewKey: "",
		onSearchChange: () => {},
		onSearchClear: () => {},
		onSearchClearQuery: () => {},
		intelligenceOpen,
		onToggleIntelligence: () =>
			setOpenPanel(intelligenceOpen ? undefined : "intelligence"),
		onOpenIntelligence: () => setOpenPanel("intelligence"),
	};
	return createElement(MailContext.Provider, { value }, children);
}

type Pane = "Reading" | "Phone";

const testRouter = (pane: Pane): AnyRouter => {
	const rootRoute = createRootRoute({
		component: () =>
			createElement(
				ComposeProvider,
				null,
				createElement(MailLayout, {
					// biome-ignore lint/correctness/noChildrenProp: no JSX in a `.ts` test, and createElement's variadic children do not satisfy a required prop
					children: createElement(Outlet),
				}),
			),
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
		component: () =>
			createElement(MailboxPane, {
				mailboxId: MAILBOX_ID,
				thread: useOpenThreadPath(),
				// biome-ignore lint/correctness/noChildrenProp: no JSX in a `.ts` test, and createElement's variadic children do not satisfy a required prop
				children: createElement(Outlet),
			}),
	});
	const threadRoute = createRoute({
		getParentRoute: () => mailboxRoute,
		path: "$threadId",
		component: Outlet,
	});
	const messageRoute = createRoute({
		getParentRoute: () => threadRoute,
		path: "$messageId",
		component: () =>
			createElement(
				Fragment,
				null,
				createElement(MailboxPane[pane]),
				createElement(MailboxPane.Intelligence),
			),
	});
	const routeTree = rootRoute.addChildren([
		mailRoute.addChildren([
			mailboxRoute.addChildren([threadRoute.addChildren([messageRoute])]),
		]),
	]);
	return createRouter({
		routeTree,
		history: createMemoryHistory({ initialEntries: [MESSAGE_PATH] }),
	}) as unknown as AnyRouter;
};

const mountAt = async (
	pane: Pane,
	options: DomOptions,
): Promise<[DomHarness, AnyRouter]> => {
	http = mockFetch((call) => {
		if (call.path.endsWith("/config")) return { accounts: [] };
		if (call.path.endsWith(`/threads/${THREAD_ID}/messages`)) {
			return { items: [row] };
		}
		if (call.path.includes("/messages/")) return describedMessage;
		if (call.path.includes("/threads")) return { items: [row] };
		return { items: [] };
	});

	const mounted = createDomHarness(options);
	harness = mounted;
	const router = testRouter(pane);
	await router.load();
	mounted.renderApp(createElement(RouterProvider, { router }));
	await settle(mounted);
	return [mounted, router];
};

const press = async (mounted: DomHarness, key: string): Promise<void> => {
	mounted.dispatch(
		mounted.window,
		new mounted.window.KeyboardEvent("keydown", { key, bubbles: true }),
	);
	await settle(mounted);
};

describe("the intelligence keys", () => {
	for (const [tier, pane, options] of [
		["on desktop", "Reading", { viewportWidth: 1400 }],
		[
			"on a phone",
			"Phone",
			{ viewportWidth: 420, pointer: "coarse", orientation: "portrait" },
		],
	] as const satisfies [string, Pane, DomOptions][]) {
		it(`${tier}, i opens the panel in the address and a second i closes it`, async () => {
			const [mounted, router] = await mountAt(pane, options);

			await press(mounted, "i");
			assert.ok(intelligenceDrawer(mounted), "pressing i opened nothing");
			assert.equal(router.state.location.hash, "intelligence");

			await press(mounted, "i");
			assert.equal(intelligenceDrawer(mounted), null, "it stayed up");
			assert.equal(router.state.location.hash, "");
		});

		it(`${tier}, b reaches block sender in the same panel`, async () => {
			const [mounted] = await mountAt(pane, options);

			await press(mounted, "b");
			assert.ok(intelligenceDrawer(mounted), "pressing b opened nothing");
		});
	}
});
