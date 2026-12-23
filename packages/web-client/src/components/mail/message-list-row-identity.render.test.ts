/**
 * A row stays the same element when mail arrives above it. A swipe acts when the
 * finger lets go, so a row that took on another message meanwhile would move the
 * wrong one.
 */
import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { act, createElement, useState } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { makeThreadMessage } from "../../test-support/fixtures";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { MessageList } from "./MessageList";

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	harness?.close();
	http?.restore();
});

(globalThis as { self?: typeof globalThis }).self ??= globalThis;

// jsdom lays nothing out, and a list without a height renders no rows.
Object.defineProperty(HTMLElement.prototype, "offsetHeight", { value: 600 });

it("keeps a row's element when mail arrives above it", async () => {
	http = mockFetch(() => ({ accounts: [], items: [] }));
	let show: (messageIds: string[]) => void = () => undefined;
	const Host = () => {
		const [messageIds, setMessageIds] = useState(["old"]);
		show = setMessageIds;
		return createElement(MessageList, {
			mailboxId: "inbox",
			threads: messageIds.map((messageId) => makeThreadMessage({ messageId })),
			isLoading: false,
			listTitle: "Inbox",
			onDeleteTargets: () => undefined,
			onMoveMessages: async () => undefined,
		});
	};
	const rootRoute = createRootRoute();
	const router = createRouter({
		routeTree: rootRoute.addChildren([
			createRoute({
				getParentRoute: () => rootRoute,
				path: "/mail",
				component: Host,
			}),
		]),
		history: createMemoryHistory({ initialEntries: ["/mail"] }),
	}) as unknown as AnyRouter;
	const dom = createDomHarness({ viewportWidth: 390 });
	harness = dom;
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	const row = () => dom.query('[data-message-id="old"]');

	await dom.waitFor(() => row() !== null, "the list is up");
	const before = row();
	act(() => show(["new", "old"]));
	assert.ok(dom.query('[data-message-id="new"]'));
	assert.ok(row() === before, "the row was given another message");
});
