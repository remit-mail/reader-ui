import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from "@tanstack/react-router";
import { createElement, useState } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	makeAccount,
	makeMailbox,
	makeSidebar,
} from "../../test-support/fixtures";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { SelectionWizardHost } from "./SelectionWizardHost";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;

let dom: DomHarness | undefined;
let http: HttpMock | undefined;
afterEach(() => {
	dom?.close();
	http?.restore();
});

it("marks a bounded selection immediately and Undo preserves messages already read", async () => {
	http = mockFetch((call) => {
		if (call.path.endsWith("/config"))
			return { accounts: [makeAccount({ accountId: "acc-1" })] };
		if (call.path.endsWith("/sidebar"))
			return makeSidebar([
				makeMailbox({ mailboxId: "inbox", fullPath: "INBOX" }),
			]);
		return { successCount: 2, failureCount: 0, items: [] };
	});
	const root = createRootRoute({ component: Outlet });
	const mail = createRoute({
		getParentRoute: () => root,
		path: "/mail",
		validateSearch: (search: Record<string, unknown>) => search,
		component: () =>
			createElement(SelectionWizardHost, {
				verb: "markRead",
				accountId: "acc-1",
				mailboxId: "inbox",
				onFinished: () => {},
				selection: [false, true].map((isRead, index) => ({
					id: `m${index}`,
					accountId: "acc-1",
					mailboxId: "inbox",
					isRead,
					sender: "Alice",
					email: "a@example.com",
					subject: "Hello",
					date: "Today",
				})),
			}),
	});
	const router = createRouter({
		routeTree: root.addChildren([mail]),
		history: createMemoryHistory({ initialEntries: ["/mail?wizard=match"] }),
	});
	await router.load();
	dom = createDomHarness();
	dom.renderApp(createElement(RouterProvider, { router }));
	await dom.flush();
	await dom.wait(20);
	await dom.waitFor(() => dom?.text().includes("Mark read") === true);
	dom.click(dom.byText("button", "Mark read"));
	await dom.waitFor(() => dom?.text().includes("Undo") === true);
	assert.equal(http.to("/messages/flags").length, 1);
	dom.click(dom.byText("button", "Undo"));
	await dom.waitFor(() => http?.to("/messages/flags").length === 2);
	assert.deepEqual(
		http.to("/messages/flags").map((call) => call.body),
		[
			{ messageIds: ["m0", "m1"], isRead: true },
			{ messageIds: ["m0"], isRead: false },
		],
	);
});

// Done rewinds one history entry per step, so a step that appears once the
// deleted rows leave the list sends it out of the app.
it("keeps its steps when the rows a delete filed leave the list", async () => {
	http = mockFetch((call) => {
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
		return { successCount: 1, failureCount: 0, items: [] };
	});
	let dropRows = () => {};
	const List = () => {
		const [selection, setSelection] = useState([
			{
				id: "m0",
				accountId: "acc-1",
				mailboxId: "inbox",
				isRead: false,
				sender: "Alice",
				email: "a@example.com",
				subject: "Hello",
				date: "Today",
			},
		]);
		dropRows = () => setSelection([]);
		return createElement(SelectionWizardHost, {
			verb: "delete",
			accountId: "acc-1",
			mailboxId: "inbox",
			onFinished: () => {},
			selection,
		});
	};
	const root = createRootRoute({ component: Outlet });
	const mail = createRoute({
		getParentRoute: () => root,
		path: "/mail",
		validateSearch: (search: Record<string, unknown>) => search,
		component: List,
	});
	const router = createRouter({
		routeTree: root.addChildren([mail]),
		history: createMemoryHistory({ initialEntries: ["/mail?wizard=match"] }),
	});
	await router.load();
	dom = createDomHarness();
	dom.renderApp(createElement(RouterProvider, { router }));
	await dom.waitFor(() => dom?.text().includes("Step 1 of 2") === true);
	dropRows();
	await dom.flush();
	assert.match(dom.text(), /Step 1 of 2/);
});
