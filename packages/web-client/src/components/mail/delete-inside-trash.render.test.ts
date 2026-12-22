/**
 * What a delete puts on the wire once the user has confirmed erasing mail in
 * Trash. The server erases a `permanent` message in whichever folder it is, so
 * the flag goes out for the rows in Trash and for no others.
 */
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { configOperationsGetConfigQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from "@tanstack/react-router";
import { createElement, type ReactNode } from "react";
import { useDeleteMessages } from "../../hooks/useDeleteMessages";
import { useEscalatedActions } from "../../hooks/useEscalatedActions";
import type { TrashSource } from "../../lib/format";
import type { WizardSelectionMessage } from "../../lib/wizard-selection";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	makeAccount,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
} from "../../test-support/fixtures";
import { type HttpMock, mockFetch } from "../../test-support/http";
import {
	SelectionWizardHost,
	type SelectionWizardHostProps,
} from "./SelectionWizardHost";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;

const INBOX = "mbx-inbox";
const TRASH = "mbx-trash";
const ACCOUNT = "acc-1";

let dom: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	dom?.close();
	dom = undefined;
	http?.restore();
	http = undefined;
});

const configWith = (source: TrashSource) => ({
	accounts: [
		makeAccount({
			accountId: ACCOUNT,
			folderAppointments: [{ role: "Trash", mailboxId: TRASH, source }],
		}),
	],
});

/** A server whose Trash becomes the user's own choice once they appoint it. */
const mount = (element: ReactNode, trash: TrashSource = "Appointed") => {
	let source = trash;
	http = mockFetch((call) => {
		if (call.path.endsWith("/config")) return configWith(source);
		if (call.path.endsWith("/sidebar"))
			return makeSidebar([
				makeMailbox({ mailboxId: INBOX, fullPath: "INBOX" }),
				makeMailbox({ mailboxId: TRASH, fullPath: "Prullenbak" }),
			]);
		if (call.method === "PUT") source = "Appointed";
		if (call.path.includes("/search")) {
			const lastPage = call.url.includes("continuationToken=");
			return {
				items: [
					makeThreadMessage({
						messageId: lastPage ? "s2" : "s1",
						mailboxId: TRASH,
					}),
				],
				continuationToken: lastPage ? undefined : "page-2",
			};
		}
		return { successCount: 1, failureCount: 0, items: [] };
	});
	const mounted = createDomHarness();
	dom = mounted;
	mounted.queryClient.setQueryData(
		configOperationsGetConfigQueryKey(),
		configWith(source),
	);
	mounted.renderApp(element);
	return mounted;
};

const press = async (mounted: DomHarness, label: string): Promise<void> => {
	const find = () =>
		mounted
			.queryAll("button")
			.find((button) => button.textContent?.trim() === label);
	await mounted.waitFor(() => find() !== undefined, `a "${label}" button`);
	const button = find();
	assert.ok(button);
	mounted.click(button);
};

const deletes = async (mounted: DomHarness, count: number) => {
	await mounted.waitFor(
		() => http?.to("/messages/delete").length === count,
		`${count} delete calls`,
	);
	return http?.to("/messages/delete").map((call) => call.body);
};

const target = (id: string, mailboxId: string) => ({
	id,
	mailboxId,
	accountId: ACCOUNT,
});

/** A control with no dialog of its own, over the folder being read. */
const DeleteButton = ({
	mailboxId,
	targets,
}: {
	mailboxId: string;
	targets: ReturnType<typeof target>[];
}) => {
	const { deleteMessages } = useDeleteMessages({ mailboxId });
	return createElement(
		"button",
		{ type: "button", onClick: () => deleteMessages(targets) },
		"Delete",
	);
};

describe("deleting one message or conversation", () => {
	it("asks inside Trash, then erases what is there and moves the rest", async () => {
		const mounted = mount(
			createElement(DeleteButton, {
				mailboxId: TRASH,
				targets: [target("m1", TRASH), target("reply", INBOX)],
			}),
		);

		await press(mounted, "Delete");
		assert.match(mounted.text(), /Permanently delete 2 messages\?/);
		await press(mounted, "Delete permanently");

		assert.deepEqual(await deletes(mounted, 2), [
			{ messageIds: ["m1"], permanent: true },
			{ messageIds: ["reply"] },
		]);
	});

	it("moves a conversation out of the inbox and leaves what is already in Trash", async () => {
		const mounted = mount(
			createElement(DeleteButton, {
				mailboxId: INBOX,
				targets: [target("m1", INBOX), target("old", TRASH)],
			}),
		);

		await press(mounted, "Delete");

		assert.deepEqual(await deletes(mounted, 1), [{ messageIds: ["m1"] }]);
	});

	it("says so when another client already moved the message to Trash", async () => {
		const mounted = mount(
			createElement(DeleteButton, {
				mailboxId: INBOX,
				targets: [target("m1", TRASH)],
			}),
		);

		await press(mounted, "Delete");

		assert.match(mounted.text(), /Already in Trash/);
	});

	it("has a guessed Trash confirmed before it erases there", async () => {
		const mounted = mount(
			createElement(DeleteButton, {
				mailboxId: TRASH,
				targets: [target("m1", TRASH)],
			}),
			"Proposed",
		);

		await press(mounted, "Delete");
		await press(mounted, "Confirm the folder");
		await press(mounted, "Set as Trash and delete 1 message");

		assert.deepEqual(await deletes(mounted, 1), [
			{ messageIds: ["m1"], permanent: true },
		]);
	});
});

const ticked = (id: string, mailboxId: string): WizardSelectionMessage => ({
	...target(id, mailboxId),
	isRead: true,
	sender: "Alice",
	email: "a@example.com",
	subject: "Hello",
	date: "Today",
});

const mountWizard = async (
	useProps: () => Pick<SelectionWizardHostProps, "selection" | "escalated">,
): Promise<DomHarness> => {
	const root = createRootRoute({ component: Outlet });
	const mail = createRoute({
		getParentRoute: () => root,
		path: "/mail",
		validateSearch: (search: Record<string, unknown>) => search,
		component: () =>
			createElement(SelectionWizardHost, {
				verb: "delete",
				accountId: ACCOUNT,
				mailboxId: TRASH,
				onFinished: () => {},
				...useProps(),
			}),
	});
	const router = createRouter({
		routeTree: root.addChildren([mail]),
		history: createMemoryHistory({ initialEntries: ["/mail?wizard=match"] }),
	});
	await router.load();
	return mount(createElement(RouterProvider, { router }));
};

describe("deleting through the selection wizard", () => {
	it("erases the ticked rows in Trash and moves the others", async () => {
		const selection = [ticked("m1", TRASH), ticked("m2", INBOX)];
		const mounted = await mountWizard(() => ({ selection }));

		await press(mounted, "Continue");
		await press(mounted, "Delete");
		assert.match(mounted.text(), /Permanently delete 2 messages\?/);
		await press(mounted, "Delete permanently");

		assert.deepEqual(await deletes(mounted, 2), [
			{ messageIds: ["m1"], permanent: true },
			{ messageIds: ["m2"] },
		]);
	});

	it("erases every page a search inside Trash matches", async () => {
		const selection = [ticked("s1", TRASH)];
		const mounted = await mountWizard(() => {
			const { runAction, stop } = useEscalatedActions({
				mailboxId: TRASH,
				enabled: true,
				predicateKey: "npm",
				searchQuery: { query: "npm" },
			});
			return {
				selection,
				escalated: {
					scope: 'matching "npm"',
					total: 2,
					searchQuery: { query: "npm" },
					run: (action, claimEnding) =>
						runAction(action, undefined, claimEnding),
					stop,
				},
			};
		});

		await press(mounted, "Continue");
		await press(mounted, "Delete");
		assert.match(mounted.text(), /Permanently delete 2 messages\?/);
		await press(mounted, "Delete permanently");

		assert.deepEqual(await deletes(mounted, 2), [
			{ messageIds: ["s1"], permanent: true },
			{ messageIds: ["s2"], permanent: true },
		]);
	});
});
