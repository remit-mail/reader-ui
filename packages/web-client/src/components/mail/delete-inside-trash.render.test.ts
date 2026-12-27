/**
 * What a delete puts on the wire once the user has confirmed erasing mail in
 * Trash, and what it says about mail that was not erased. `permanent` goes out
 * for the rows in Trash and for no others. Every row names the folder it was in.
 */

import "../../test-support/client-router";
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
import {
	act,
	createElement,
	type ReactNode,
	useEffect,
	useMemo,
	useState,
} from "react";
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
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";
import { useDeleteConfirm } from "./DeleteConfirmProvider";
import {
	SelectionWizardHost,
	type SelectionWizardHostProps,
} from "./SelectionWizardHost";

const INBOX = "mbx-inbox";
const TRASH = "mbx-trash";
const ARCHIVE = "mbx-archive";
const ACCOUNT = "acc-1";
const OTHER_ACCOUNT = "acc-2";
const OTHER_TRASH = "mbx-trash-2";

let dom: DomHarness | undefined;
let http: HttpMock | undefined;
/** Messages the server finds in another folder than the delete names. */
let elsewhere: string[] = [];
let losesAnswer = false;
/** What the search finds in Trash, one message a page. */
let found: string[] = [];
let onDelete: () => Response | undefined = () => undefined;

afterEach(() => {
	elsewhere = [];
	losesAnswer = false;
	found = [];
	onDelete = () => undefined;
	dom?.close();
	dom = undefined;
	http?.restore();
	http = undefined;
});

/** A server whose Trash becomes the user's own choice once they appoint it. */
const mount = (
	element: ReactNode,
	trash: TrashSource = "Appointed",
	otherTrash = trash,
) => {
	const appointed = new Map<string, string>();
	const config = () => ({
		accounts: [
			{ accountId: ACCOUNT, mailboxId: TRASH, source: trash },
			{
				accountId: OTHER_ACCOUNT,
				mailboxId: OTHER_TRASH,
				source: otherTrash,
			},
		].map(({ accountId, mailboxId, source }) =>
			makeAccount({
				accountId,
				folderAppointments: [
					{
						role: "Trash",
						mailboxId: appointed.get(accountId) ?? mailboxId,
						source: appointed.has(accountId) ? "Appointed" : source,
					},
				],
			}),
		),
	});
	http = mockFetch((call) => {
		if (call.path.endsWith("/config")) return config();
		if (call.path.endsWith("/sidebar"))
			return makeSidebar([
				makeMailbox({ mailboxId: INBOX, fullPath: "INBOX" }),
				makeMailbox({ mailboxId: TRASH, fullPath: "Prullenbak" }),
				makeMailbox({ mailboxId: ARCHIVE, fullPath: "Archief" }),
				makeMailbox({
					mailboxId: OTHER_TRASH,
					accountId: OTHER_ACCOUNT,
					fullPath: "Papierkorb",
				}),
			]);
		if (call.method === "PUT")
			appointed.set(
				call.path.includes(OTHER_ACCOUNT) ? OTHER_ACCOUNT : ACCOUNT,
				(call.body as { mailboxId: string }).mailboxId,
			);
		if (call.path.includes("/search")) {
			const after = new URL(call.url, "http://test").searchParams.get(
				"continuationToken",
			);
			const at = after === null ? 0 : found.indexOf(after) + 1;
			return {
				items: found
					.slice(at, at + 1)
					.map((messageId) =>
						makeThreadMessage({ messageId, mailboxId: TRASH }),
					),
				continuationToken: at + 1 < found.length ? found[at] : undefined,
			};
		}
		if (call.path.endsWith("/messages/delete")) {
			const refused = onDelete();
			if (refused) return refused;
			if (losesAnswer) throw new TypeError("Failed to fetch");
			const { messageIds } = call.body as { messageIds: string[] };
			const failureCount = messageIds.filter((id) =>
				elsewhere.includes(id),
			).length;
			return { successCount: messageIds.length - failureCount, failureCount };
		}
		return { items: [] };
	});
	const mounted = createDomHarness();
	dom = mounted;
	mounted.queryClient.setQueryData(
		configOperationsGetConfigQueryKey(),
		config(),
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

const banner = (mounted: DomHarness): Element | null =>
	mounted.query('[aria-label="Notifications"]');

const pickArchive = async (mounted: DomHarness): Promise<void> => {
	const archive = '[aria-label="Set Archief, 0 messages, as Trash"]';
	await mounted.waitFor(() => mounted.query(archive) !== null, "the folder");
	mounted.click(mounted.query(archive) as HTMLElement);
};

const deletes = async (mounted: DomHarness, count: number) => {
	await mounted.waitFor(
		() => http?.to("/messages/delete").length === count,
		`${count} delete calls`,
	);
	return http?.to("/messages/delete").map((call) => call.body);
};

const target = (id: string, mailboxId: string, accountId = ACCOUNT) => ({
	id,
	mailboxId,
	accountId,
});

const erased = (id: string, expectedMailboxId: string) => ({
	messageIds: [id],
	permanent: true,
	expectedMailboxId,
});

/** A row outside Trash that a confirmed permanent delete covers. */
const moved = (id: string, expectedMailboxId: string) => ({
	messageIds: [id],
	permanent: false,
	expectedMailboxId,
});

/** A control with no dialog of its own, over the folder being read. */
const DeleteButton = ({
	mailboxId,
	threadId,
	targets,
}: {
	mailboxId: string;
	threadId?: string;
	targets: ReturnType<typeof target>[];
}) => {
	const { deleteMessages } = useDeleteMessages({ mailboxId, threadId });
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
			erased("m1", TRASH),
			moved("reply", INBOX),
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

		assert.deepEqual(await deletes(mounted, 1), [
			{ messageIds: ["m1"], expectedMailboxId: INBOX },
		]);
	});

	it("sends nothing for a message another client already moved to Trash", async () => {
		const mounted = mount(
			createElement(DeleteButton, {
				mailboxId: INBOX,
				targets: [target("m1", TRASH)],
			}),
		);

		await press(mounted, "Delete");

		assert.equal(http?.to("/messages/delete").length, 0);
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

		assert.deepEqual(await deletes(mounted, 1), [erased("m1", TRASH)]);
	});

	it("erases nothing when another conversation is open by the time the folder is confirmed", async () => {
		const OpenAnother = () => {
			const { setOpenThread } = useDeleteConfirm();
			return createElement(
				"button",
				{ type: "button", onClick: () => setOpenThread("another") },
				"Open another",
			);
		};
		const mounted = mount(
			createElement(
				"div",
				null,
				createElement(DeleteButton, {
					mailboxId: TRASH,
					threadId: "one",
					targets: [target("m1", TRASH)],
				}),
				createElement(OpenAnother),
			),
			"Proposed",
		);

		await press(mounted, "Delete");
		await press(mounted, "Confirm the folder");
		await press(mounted, "Open another");
		await press(mounted, "Set as Trash and delete 1 message");
		await mounted.waitFor(
			() => http?.calls.some(({ method }) => method === "PUT") ?? false,
			"the folder to be set",
		);
		await mounted.wait(20);

		assert.equal(http?.to("/messages/delete").length, 0);
		assert.doesNotMatch(mounted.text(), /Permanently delete/);
	});
});

const ticked = (
	id: string,
	mailboxId: string,
	accountId = ACCOUNT,
): WizardSelectionMessage => ({
	...target(id, mailboxId, accountId),
	isRead: true,
	sender: "Alice",
	email: "a@example.com",
	subject: "Hello",
	date: "Today",
});

const mountWizard = async (
	useProps: () => Pick<SelectionWizardHostProps, "selection" | "escalated">,
	trash?: TrashSource,
	otherTrash?: TrashSource,
	isSelected = () => true,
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
		history: createMemoryHistory({ initialEntries: ["/mail"] }),
	});
	await router.load();
	const mounted = mount(
		createElement(RouterProvider, { router }),
		trash,
		otherTrash,
	);
	await mounted.waitFor(isSelected, "the selection");
	// Opened over the list, as a verb on the selection bar opens it.
	await act(() =>
		router.navigate({ to: "/mail", search: { wizard: "match" } }),
	);
	return mounted;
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
			erased("m1", TRASH),
			moved("m2", INBOX),
		]);
	});

	it("moves ticked rows from the folder each was in, and leaves one that has left it", async () => {
		elsewhere = ["m2"];
		const selection = [ticked("m1", INBOX), ticked("m2", ARCHIVE)];
		const mounted = await mountWizard(() => ({ selection }));

		await press(mounted, "Delete");

		assert.deepEqual(await deletes(mounted, 2), [
			{ messageIds: ["m1"], expectedMailboxId: INBOX },
			{ messageIds: ["m2"], expectedMailboxId: ARCHIVE },
		]);
		await mounted.waitFor(
			() => mounted.text().includes("1 of 2 deleted."),
			"the count",
		);
	});

	it("sends every confirmed row with the folder it was in, and gives one count", async () => {
		elsewhere = ["moved-in", "moved-out"];
		let refresh = (_rows: WizardSelectionMessage[]) => {};
		const mounted = await mountWizard(() => {
			const [selection, setSelection] = useState([
				ticked("m1", TRASH),
				ticked("moved-in", INBOX),
				ticked("moved-out", TRASH),
			]);
			refresh = setSelection;
			return { selection };
		});

		await press(mounted, "Continue");
		await press(mounted, "Delete");
		act(() => refresh([ticked("m1", TRASH), ticked("moved-in", TRASH)]));
		await press(mounted, "Delete permanently");

		assert.deepEqual(await deletes(mounted, 2), [
			{ ...erased("m1", TRASH), messageIds: ["m1", "moved-out"] },
			moved("moved-in", INBOX),
		]);
		await mounted.waitFor(
			() => mounted.text().includes("1 of 3 deleted."),
			"the count",
		);
		assert.match(
			mounted.text(),
			/The rest was moved or changed in the meantime, so Remit left it alone/,
		);
		assert.equal(banner(mounted), null, "the wizard says it already");
	});

	it("says that the first try may have erased the mail a second one misses", async () => {
		losesAnswer = true;
		const selection = [ticked("m1", TRASH)];
		const mounted = await mountWizard(() => ({ selection }));
		await press(mounted, "Continue");
		await press(mounted, "Delete");
		await press(mounted, "Delete permanently");
		await mounted.waitFor(() => mounted.text().includes("isn't sure"));

		losesAnswer = false;
		elsewhere = ["m1"];
		await press(mounted, "Try again");
		await mounted.waitFor(() =>
			mounted.text().includes("This mail is no longer in Trash"),
		);
		assert.match(mounted.text(), /first try may have deleted it already/);
		assert.equal(banner(mounted), null, "the wizard says it already");
		assert.doesNotMatch(mounted.text(), /Deleted 0|0 of 1/);
		assert.deepEqual(await deletes(mounted, 2), [
			erased("m1", TRASH),
			erased("m1", TRASH),
		]);
	});

	it("says why the server refused a delete, without a banner over Exit", async () => {
		onDelete = () => httpError(403, "This account is read only.");
		const selection = [ticked("m1", INBOX)];
		const mounted = await mountWizard(() => ({ selection }));
		await press(mounted, "Delete");
		await mounted.waitFor(() =>
			mounted.text().includes("Couldn't start delete"),
		);
		assert.match(
			mounted.text(),
			/Nothing has changed\. This account is read only\./,
		);
		assert.equal(banner(mounted), null, "the wizard says it already");
	});

	it("has every account's guessed Trash confirmed before it erases", async () => {
		const selection = [
			ticked("m1", TRASH),
			ticked("m2", OTHER_TRASH, OTHER_ACCOUNT),
		];
		const mounted = await mountWizard(() => ({ selection }), "Proposed");

		await press(mounted, "Continue");
		await press(mounted, "Delete");
		await press(mounted, "Confirm the folder");
		await press(mounted, "Set as Trash and delete 2 messages");
		await press(mounted, "Confirm the folder");
		await press(mounted, "Set as Trash and delete 2 messages");

		assert.deepEqual(await deletes(mounted, 2), [
			erased("m1", TRASH),
			erased("m2", OTHER_TRASH),
		]);
	});

	it("asks before it erases rows in a folder picked as Trash on the way", async () => {
		const selection = [
			ticked("m1", TRASH),
			ticked("archived", ARCHIVE),
			ticked("m2", OTHER_TRASH, OTHER_ACCOUNT),
		];
		const mounted = await mountWizard(() => ({ selection }), "Proposed");

		await press(mounted, "Continue");
		await press(mounted, "Delete");
		await press(mounted, "Confirm the folder");
		await pickArchive(mounted);
		await press(mounted, "Set as Trash and delete 3 messages");
		await press(mounted, "Confirm the folder");
		await press(mounted, "Set as Trash and delete 3 messages");
		await press(mounted, "Delete permanently");

		assert.deepEqual(await deletes(mounted, 3), [
			moved("m1", TRASH),
			erased("archived", ARCHIVE),
			erased("m2", OTHER_TRASH),
		]);
	});

	it("asks before it erases rows in the Trash of an account it did not ask about", async () => {
		const selection = [
			ticked("m1", TRASH),
			ticked("m2", OTHER_TRASH, OTHER_ACCOUNT),
		];
		const mounted = await mountWizard(
			() => ({ selection }),
			"Proposed",
			"Appointed",
		);

		await press(mounted, "Continue");
		await press(mounted, "Delete");
		await press(mounted, "Confirm the folder");
		await pickArchive(mounted);
		await press(mounted, "Set as Trash and delete 2 messages");
		await press(mounted, "Delete permanently");

		assert.deepEqual(await deletes(mounted, 2), [
			moved("m1", TRASH),
			erased("m2", OTHER_TRASH),
		]);
	});

	/** The review of a delete of everything a search in Trash finds. */
	const openSearchReview = async (): Promise<DomHarness> => {
		found = ["s1", "s2"];
		const selection = [ticked("s1", TRASH)];
		let isSelected = false;
		const useSearch = () => {
			const { escalate, phase, runAction, stop } = useEscalatedActions({
				mailboxId: TRASH,
				enabled: true,
				predicateKey: "npm",
				searchQuery: { query: "npm" },
			});
			useEffect(() => escalate(), [escalate]);
			const escalated = useMemo(
				() =>
					phase.kind === "escalated"
						? {
								scope: 'matching "npm"',
								messages: phase.messages.map((message) => ({
									...message,
									...target(message.id, TRASH),
									permanent: false,
								})),
								run: runAction,
								stop,
							}
						: undefined,
				[phase, runAction, stop],
			);
			isSelected = escalated !== undefined;
			return { selection, escalated };
		};
		const mounted = await mountWizard(
			useSearch,
			undefined,
			undefined,
			() => isSelected,
		);
		await press(mounted, "Continue");
		return mounted;
	};

	const askAboutSearch = async (): Promise<DomHarness> => {
		const mounted = await openSearchReview();
		await mounted.waitFor(() =>
			mounted.text().includes('Delete all 2 messages matching "npm"'),
		);
		assert.doesNotMatch(mounted.text(), /by the time it runs/);
		await press(mounted, "Delete");
		assert.match(mounted.text(), /Permanently delete 2 messages\?/);
		return mounted;
	};

	/** What the delete calls asked to erase, once the wizard has closed. */
	const erasedBySearch = async (mounted: DomHarness) => {
		await mounted.waitFor(() => mounted.text() === "", "the end of the run");
		return http?.to("/messages/delete").flatMap((call) => {
			const { messageIds, ...rest } = call.body as ReturnType<typeof erased>;
			assert.deepEqual(rest, { permanent: true, expectedMailboxId: TRASH });
			return messageIds;
		});
	};

	it("leaves mail that comes into Trash during the first run", async () => {
		const mounted = await askAboutSearch();
		onDelete = () => {
			if (!found.includes("late")) found.push("late");
			return undefined;
		};
		await press(mounted, "Delete permanently");

		assert.deepEqual(await erasedBySearch(mounted), ["s1", "s2"]);
	});

	it("leaves mail that comes into Trash while the question is on screen", async () => {
		const mounted = await askAboutSearch();
		found.push("late");
		await press(mounted, "Delete permanently");

		assert.deepEqual(await erasedBySearch(mounted), ["s1", "s2"]);
	});

	it("leaves mail that comes into Trash before Try again", async () => {
		losesAnswer = true;
		const mounted = await askAboutSearch();
		await press(mounted, "Delete permanently");
		await mounted.waitFor(() => mounted.text().includes("isn't sure"));

		losesAnswer = false;
		found.push("late");
		await press(mounted, "Try again");

		const sent = await erasedBySearch(mounted);
		assert.deepEqual([...new Set(sent)], ["s1", "s2"]);
	});
});
