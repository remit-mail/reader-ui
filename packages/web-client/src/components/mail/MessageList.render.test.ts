/**
 * The mounted list: which row Enter opens, and that a row keeps its element.
 *
 * Enter opens the row the keyboard cursor is on, even while the reading pane is
 * still catching up to an earlier cursor move.
 *
 * On desktop the pane follows the cursor: a `j` opens its row a beat later. That
 * open is a navigation, and the list only learns of it when the route hands the
 * opened row back as `selectedMessageId`. If the user pressed `j` again in
 * between, the late arrival used to drag the cursor back to the row it opened,
 * so Enter opened the earlier row instead of the one under the cursor.
 *
 * The host below holds `selectedMessageId` back on purpose, which is what makes
 * that window as wide as the test needs: the URL moves at once, the list hears
 * about it only when the test releases it.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from "@tanstack/react-router";
import { act, createElement, createRef, useState } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { makeAccount, makeThreadMessage } from "../../test-support/fixtures";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { MessageList, type MessageListCommands } from "./MessageList";

const MAILBOX_ID = "mbx-inbox";
const LIST_PATH = `/mail/${MAILBOX_ID}`;

const thread = (messageId: string) =>
	makeThreadMessage({
		messageId,
		threadId: `thread-${messageId}`,
		mailboxId: MAILBOX_ID,
	});
const threads = ["msg-a", "msg-b", "msg-c"].map(thread);
const [FIRST, SECOND] = threads;

const openPath = (messageId: string): string =>
	`${LIST_PATH}/thread-${messageId}/${messageId}`;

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

// jsdom lays nothing out, and a list without a height renders no rows.
Object.defineProperty(HTMLElement.prototype, "offsetHeight", { value: 600 });

interface Mounted {
	mounted: DomHarness;
	router: AnyRouter;
	commands: () => MessageListCommands;
	cursor: () => string | undefined;
	releaseOpen: (messageId: string) => void;
	arrive: (messageId: string) => void;
	fail: () => void;
}

const mount = async (viewportWidth = 1440): Promise<Mounted> => {
	http = mockFetch((call) => {
		if (call.path.endsWith("/config")) {
			return { accounts: [makeAccount({ accountId: "acc-1" })] };
		}
		return { items: [] };
	});

	const commandsRef = createRef<MessageListCommands | null>();
	let cursor: string | undefined;
	let setSelected: ((messageId: string | undefined) => void) | undefined;
	let arrive: (messageId: string) => void = () => undefined;
	let fail: () => void = () => undefined;

	const Host = () => {
		const [selected, set] = useState<string | undefined>(undefined);
		setSelected = set;
		const [rows, setRows] = useState(threads);
		arrive = (messageId) => setRows([thread(messageId), ...rows]);
		const [isError, setIsError] = useState(false);
		fail = () => setIsError(true);
		return createElement(
			"div",
			null,
			createElement(MessageList, {
				mailboxId: MAILBOX_ID,
				accountId: "acc-1",
				threads: rows,
				selectedMessageId: selected,
				isLoading: false,
				isError,
				listTitle: "Inbox",
				onDeleteMessages: () => undefined,
				onMoveMessages: async () => undefined,
				commandsRef,
				onTriageContextChange: (context) => {
					cursor = context.focusedMessageId;
				},
			}),
			createElement(Outlet),
		);
	};

	const rootRoute = createRootRoute({ component: Outlet });
	const mailRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: "/mail",
		validateSearch: (search: Record<string, unknown>) => search,
		component: Outlet,
	});
	const mailboxRoute = createRoute({
		getParentRoute: () => mailRoute,
		path: "$mailboxId",
		component: Host,
	});
	const listRoute = createRoute({
		getParentRoute: () => mailboxRoute,
		path: "/",
	});
	const threadRoute = createRoute({
		getParentRoute: () => mailboxRoute,
		path: "$threadId",
	});
	const messageRoute = createRoute({
		getParentRoute: () => threadRoute,
		path: "$messageId",
	});
	const router = createRouter({
		routeTree: rootRoute.addChildren([
			mailRoute.addChildren([
				mailboxRoute.addChildren([
					listRoute,
					threadRoute.addChildren([messageRoute]),
				]),
			]),
		]),
		history: createMemoryHistory({ initialEntries: [LIST_PATH] }),
	}) as unknown as AnyRouter;
	await router.load();

	const mounted = createDomHarness({ viewportWidth });
	harness = mounted;
	mounted.renderApp(createElement(RouterProvider, { router }));
	await mounted.waitFor(
		() => commandsRef.current !== null,
		"the list published its commands",
	);

	return {
		mounted,
		router,
		commands: () => {
			const commands = commandsRef.current;
			assert.ok(commands, "the list is mounted");
			return commands;
		},
		cursor: () => cursor,
		releaseOpen: (messageId) => act(() => setSelected?.(messageId)),
		arrive: (messageId) => act(() => arrive(messageId)),
		fail: () => act(() => fail()),
	};
};

describe("Enter after a cursor move the reading pane has not caught up to", () => {
	it("keeps the cursor on the newer row and opens that row", async () => {
		const { mounted, router, commands, cursor, releaseOpen } = await mount();

		act(() => commands().focusNext());
		await mounted.waitFor(
			() => router.state.location.pathname === openPath(FIRST.messageId),
			"the pane followed the cursor onto the first row",
		);

		act(() => commands().focusNext());
		await mounted.flush();
		assert.equal(cursor(), SECOND.messageId, "j moved the cursor on");

		releaseOpen(FIRST.messageId);
		await mounted.flush();

		assert.equal(
			cursor(),
			SECOND.messageId,
			"the late open dragged the cursor back to the row it opened",
		);

		const pushesBefore = router.history.length;
		act(() => commands().openFocused());
		await mounted.waitFor(
			() => router.history.length > pushesBefore,
			"Enter opened a row",
		);
		assert.equal(
			router.state.location.pathname,
			openPath(SECOND.messageId),
			"Enter opened a row other than the one under the cursor",
		);
	});
});

// A swipe acts when the finger lets go, so a row that took on another message
// meanwhile would move the wrong one.
it("keeps a row's element when mail arrives above it", async () => {
	const { mounted, arrive } = await mount(390);
	const row = (messageId: string) =>
		mounted.query(`[data-message-id="${messageId}"]`);
	await mounted.waitFor(() => row("msg-a") !== null, "the list is up");
	const before = row("msg-a");
	arrive("msg-new");
	assert.ok(row("msg-new"));
	assert.ok(row("msg-a") === before, "the row was given another message");
});

// A failed refresh keeps the rows it had, under an error that hides them.
it("ticks no rows that an error hides", async () => {
	const { mounted, fail } = await mount();
	const selectAll = () =>
		mounted.query('[data-selection-bar] [role="checkbox"]');
	assert.equal(selectAll()?.getAttribute("aria-disabled"), null);
	fail();
	assert.equal(selectAll()?.getAttribute("aria-disabled"), "true");
});

// The events come in the order Chromium sends them for real fingers and a real mouse.
describe("a long press on a phone", () => {
	const [mouse, finger, secondFinger, keyboard] = [1, 2, 3, -1];

	const mountPhone = async () => {
		const { mounted, router } = await mount(390);
		const row = (messageId: string): HTMLElement => {
			const found = mounted.query(`[data-message-id="${messageId}"]`);
			assert.ok(found, `no row for ${messageId}`);
			return found;
		};
		const send = (type: string, messageId: string, pointerId: number) =>
			mounted.dispatch(
				row(messageId),
				new PointerEvent(type, {
					bubbles: true,
					cancelable: true,
					pointerId,
					pointerType: pointerId === mouse ? "mouse" : "touch",
					isPrimary: pointerId !== secondFinger,
					buttons: type === "pointerdown" ? 1 : 0,
				}),
			);
		const ticked = () =>
			mounted
				.queryAll('[data-message-id][aria-selected="true"]')
				.map((element) => element.dataset.messageId);
		await mounted.waitFor(
			() => mounted.query('[data-message-id="msg-a"]') !== null,
			"the list is up",
		);
		send("pointerdown", "msg-a", finger);
		await mounted.waitFor(() => ticked().length > 0, "the press ticked a row");
		return {
			send,
			ticked,
			opened: async () => {
				await mounted.flush();
				return router.state.location.pathname !== LIST_PATH;
			},
		};
	};

	it("ticks only that email and does not open it", async () => {
		const { send, ticked, opened } = await mountPhone();
		send("pointerup", "msg-a", finger);
		send("click", "msg-a", finger);
		assert.deepEqual(ticked(), ["msg-a"]);
		assert.equal(await opened(), false);
	});

	it("leaves a mouse click during the hold alone", async () => {
		const { send, ticked, opened } = await mountPhone();
		send("pointerdown", "msg-b", mouse);
		send("pointerup", "msg-b", mouse);
		send("click", "msg-b", mouse);
		assert.deepEqual(ticked(), ["msg-a", "msg-b"]);
		send("pointerup", "msg-a", finger);
		send("click", "msg-a", finger);
		assert.deepEqual(ticked(), ["msg-a", "msg-b"]);
		assert.equal(await opened(), false);
	});

	it("leaves the next Enter alone after a press with two fingers", async () => {
		const { send, ticked, opened } = await mountPhone();
		// Neither finger gets a click.
		send("pointerdown", "msg-c", secondFinger);
		send("pointerup", "msg-a", finger);
		send("pointerup", "msg-c", secondFinger);
		// Enter on a row reaches the page as a click without a pointer.
		send("click", "msg-b", keyboard);
		assert.deepEqual(ticked(), ["msg-a", "msg-b"]);
		assert.equal(await opened(), false);
	});
});
