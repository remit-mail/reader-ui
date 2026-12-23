import "../../test-support/client-router";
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
import { createElement } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	makeAccount,
	makeMailbox,
	makeSidebar,
} from "../../test-support/fixtures";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { SelectionWizardHost } from "./SelectionWizardHost";

let dom: DomHarness | undefined;
let http: HttpMock | undefined;
afterEach(() => {
	dom?.close();
	http?.restore();
});

it("waits for the mail outside the inbox after the rule's own job is done", async () => {
	let finished = false;
	let answerMove: (answer: unknown) => void = () => {};
	const requests = mockFetch((call) => {
		if (call.path.endsWith("/config"))
			return {
				accounts: [
					makeAccount({
						accountId: "acc-1",
						folderAppointments: [
							{ role: "Inbox", mailboxId: "inbox", source: "Flagged" },
						],
					}),
				],
			};
		if (call.path.endsWith("/sidebar"))
			return makeSidebar([
				makeMailbox({ mailboxId: "inbox", fullPath: "INBOX" }),
				makeMailbox({ mailboxId: "work", fullPath: "Work" }),
				makeMailbox({ mailboxId: "receipts", fullPath: "Receipts" }),
			]);
		if (call.path.endsWith("/filters") && call.method === "POST")
			return { filterId: "filter", organizeJobId: "job" };
		if (call.path.endsWith("/organize/job"))
			return {
				organizeJobId: "job",
				state: "Complete",
				matchedCount: 1,
				appliedCount: 1,
				failedCount: 0,
			};
		if (call.path.endsWith("/messages/move"))
			return new Promise((resolve) => {
				answerMove = resolve;
			});
		if (/\/messages\/m\d$/.test(call.path)) return new Promise(() => {});
		return { items: [], matchedCount: 1, messageIds: ["m0"] };
	});
	http = requests;
	const root = createRootRoute({ component: Outlet });
	const mail = createRoute({
		getParentRoute: () => root,
		path: "/mail",
		validateSearch: (search: Record<string, unknown>) => search,
		component: () =>
			createElement(SelectionWizardHost, {
				verb: "organize",
				accountId: "acc-1",
				mailboxId: "inbox",
				onFinished: () => {
					finished = true;
				},
				selection: ["inbox", "work"].map((mailboxId, index) => ({
					id: `m${index}`,
					accountId: "acc-1",
					mailboxId,
					isRead: false,
					sender: "Alice",
					email: "alice@example.com",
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
	const mounted = createDomHarness({ viewportWidth: 1440 });
	dom = mounted;
	mounted.renderApp(createElement(RouterProvider, { router }));
	const press = async (text: string, selector = "button") => {
		const find = () =>
			mounted
				.queryAll<HTMLButtonElement>(selector)
				.find((el) => el.textContent?.includes(text) && !el.disabled);
		await mounted.waitFor(() => find() !== undefined);
		mounted.click(find() as HTMLElement);
	};
	const step = (name: string) =>
		mounted.waitFor(
			() =>
				(router.state.location.search as { wizard?: string }).wizard === name,
		);
	await press("Its properties");
	await press("Continue");
	await step("properties");
	await press("Continue");
	await step("folder");
	await press("Receipts", '[role="treeitem"]');
	await press("Continue");
	await step("rule");
	await press("Keep doing this");
	await press("Continue");
	await step("name");
	await press("Continue");
	await step("review");
	// Saving waits for the preview, and the sample is asked for after it.
	await mounted.waitFor(() => requests.to("/messages/m0").length > 0);
	await press("Save rule");
	await mounted.waitFor(() => requests.to("/messages/move").length === 1);
	await mounted.waitFor(() =>
		mounted.queryClient
			.getQueryCache()
			.getAll()
			.some(
				({ state }) =>
					(state.data as { state?: string } | undefined)?.state === "Complete",
			),
	);
	await mounted.flush();
	assert.match(mounted.text(), /Moving the mail already in your mailbox/);
	assert.equal(finished, false, "closed while the move was still out");
	answerMove({ successCount: 1, failureCount: 0 });
	await mounted.waitFor(() => finished);
});
