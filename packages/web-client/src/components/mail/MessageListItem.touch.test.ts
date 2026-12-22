/**
 * The mailbox row below the desktop width: a button rather than a link, because
 * a long press on a link opens the browser's own menu (#116), and one that still
 * takes a keyboard's modifiers, on a tablet or in a half-screen window (#586).
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import type { SelectionModifiers } from "@remit/ui";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { createElement } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { MessageListItem } from "./MessageListItem";

const HALF_SCREEN_WIDTH = 900;

let harness: DomHarness | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
});

const thread = {
	threadMessageId: "tm-1",
	threadId: "th-1",
	messageId: "msg-1",
	accountId: "acc-1",
	accountConfigId: "acc-1",
	mailboxId: "mbx-1",
	subject: "Q3 planning notes",
	fromName: "Alex Rivera",
	fromEmail: "alex@example.com",
	snippet: "Notes from the planning session.",
	sentDate: 0,
	isRead: false,
	hasAttachment: false,
	hasStars: false,
	star: "None",
	isDeleted: false,
	senderTrust: "unknown",
	spamVerdict: { state: "NotChecked" },
	spamCleared: false,
	createdAt: 0,
	updatedAt: 0,
} as unknown as RemitImapThreadMessageResponse;

// The router reads `self` at construction; the shared jsdom globals stop at
// `window`.
(globalThis as { self?: typeof globalThis }).self ??= globalThis;

const rootRoute = createRootRoute();
const mailRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/mail/$mailboxId",
});
const messageRoute = createRoute({
	getParentRoute: () => mailRoute,
	path: "$threadId/$messageId",
});

interface Mounted {
	row: HTMLElement;
	router: AnyRouter;
	selects: SelectionModifiers[];
	acts: string[];
}

const mountRow = ({
	selectionTakesIt = true,
	isMultiSelectMode = false,
} = {}): Mounted => {
	const acts: string[] = [];
	const selects: SelectionModifiers[] = [];
	const router = createRouter({
		routeTree: rootRoute.addChildren([mailRoute.addChildren([messageRoute])]),
		history: createMemoryHistory({ initialEntries: ["/mail/mbx-1"] }),
	}) as unknown as AnyRouter;
	const created = createDomHarness({ viewportWidth: HALF_SCREEN_WIDTH });
	harness = created;
	created.renderApp(
		createElement(RouterContextProvider, {
			router,
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(MessageListItem, {
				thread,
				mailboxId: "mbx-1",
				junkMailboxIds: new Set<string>(),
				isSelected: false,
				isChecked: false,
				onToggleCheck: () => acts.push("tick"),
				onRowSelect: (_id: string, modifiers: SelectionModifiers) => {
					selects.push(modifiers);
					return selectionTakesIt;
				},
				isMultiSelectMode,
				onLongPress: () => acts.push("select"),
				isDesktop: false,
				onDelete: () => acts.push("delete"),
				onToggleRead: () => acts.push("read"),
			}),
		}),
	);
	const row = created.query("button[data-message-row]");
	assert.ok(row, "the row did not mount");
	return { row, router, selects, acts };
};

/** A press and release; the click follows, as in a browser. */
const tap = (row: Element, modifiers: Partial<SelectionModifiers> = {}) => {
	for (const type of ["pointerdown", "mousedown", "pointerup", "click"])
		harness?.dispatch(
			row,
			new (type.startsWith("pointer") ? PointerEvent : MouseEvent)(type, {
				bubbles: true,
				cancelable: true,
				buttons: 1,
				...modifiers,
			}),
		);
};

const drag = (row: Element, by: number) => {
	for (const [type, clientX] of [
		["pointerdown", 200],
		["pointermove", 200 + by / 2],
		["pointermove", 200 + by],
		["pointerup", 200 + by],
	] as const)
		harness?.dispatch(
			row,
			new PointerEvent(type, {
				bubbles: true,
				buttons: type === "pointerup" ? 0 : 1,
				pointerType: "touch",
				pointerId: 1,
				clientX,
				clientY: 10,
			}),
		);
};

// The conversation the row opened is the address, so the message it named is the
// last segment of the path.
const openedMessageId = (router: AnyRouter): string | undefined =>
	router.state.location.pathname.split("/")[4];

describe("the mailbox row below the desktop width", () => {
	it("opens on a tap, without a link", async () => {
		const { row, router, selects } = mountRow();
		assert.equal(harness?.queryAll("a").length, 0);

		tap(row);
		await harness?.flush();

		assert.deepEqual(selects, []);
		assert.equal(openedMessageId(router), "msg-1");
	});

	it("gives a modified press to the selection", async () => {
		const { row, router, selects } = mountRow();

		tap(row, { shiftKey: true });
		await harness?.flush();

		assert.deepEqual(selects, [
			{ shiftKey: true, metaKey: false, ctrlKey: false },
		]);
		assert.equal(openedMessageId(router), undefined);
	});

	it("opens when the selection declines the modified press", async () => {
		const { row, router } = mountRow({ selectionTakesIt: false });

		tap(row, { metaKey: true });
		await harness?.flush();

		assert.equal(openedMessageId(router), "msg-1");
	});

	it("reveals an action on each side and acts on a tap", () => {
		const { row, acts } = mountRow();

		drag(row, 80);
		harness?.click(harness.byText("button", "Mark read"));
		drag(row, -80);
		harness?.click(harness.byText("button", "Delete"));

		assert.deepEqual(acts, ["read", "delete"]);
	});

	it("starts selecting on a long press and does not open", async () => {
		const { row, router, acts } = mountRow();

		harness?.dispatch(
			row,
			new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }),
		);
		await harness?.wait(560);
		harness?.dispatch(row, new PointerEvent("pointerup", { bubbles: true }));
		harness?.click(row);
		await harness?.flush();

		assert.deepEqual(acts, ["select"]);
		assert.equal(openedMessageId(router), undefined);
	});

	it("ticks on a tap while selecting, and does not swipe", () => {
		const { row, acts } = mountRow({ isMultiSelectMode: true });

		drag(row, -80);
		assert.equal(harness?.queryAll("button").length, 1);
		tap(row);

		assert.deepEqual(acts, ["tick"]);
	});
});
