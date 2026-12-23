/**
 * A coded 409 must reach the surface that answers it and nothing else (#1004).
 *
 * Both delete paths raise through `useMutation`, and the app wires the global
 * fail-fast sink on the `MutationCache` (`shell/index.tsx`), where a 409 with
 * no `meta` escalates to the full-screen fatal overlay. The prompt then opens
 * underneath a red page nobody can see past — the refusal is handled and still
 * never reaches the user. Every other test mounts on the harness's plain
 * `QueryClient`, which has no such sink, so none of them can see this.
 *
 * Mounted here on the client the app actually builds, with the error
 * interceptor registered.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { configOperationsGetConfigQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, createElement } from "react";
import { BulkRunProvider } from "../components/mail/BulkRunProvider";
import { DeleteConfirmProvider } from "../components/mail/DeleteConfirmProvider";
import { RoleAppointmentPromptProvider } from "../components/mail/RoleAppointmentPromptProvider";
import { ErrorBannerProvider } from "../components/ui/ErrorBannerProvider";
import { __resetFatalError, getCurrentFatalError } from "../lib/fatal-error";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import { type HttpMock, mockFetch } from "../test-support/http";
import { useDeleteMessages } from "./useDeleteMessages";
import { type EmptyTrashState, useEmptyTrash } from "./useEmptyTrash";
import { useMoveMessages } from "./useMoveMessages";
import "../lib/client";

const ACCOUNT = "acc-1";
const INBOX = "mbx-inbox";
const TRASH = "mbx-trash";
const ARCHIVE = "mbx-archive";

let harness: DomHarness | undefined;
let http: HttpMock | undefined;
let deleteMessages: ((messageIds: string[]) => void) | undefined;
let deleteFrom: ((mailboxIds: string[]) => void) | undefined;
let moveMessages:
	| ((messageIds: string[], destinationMailboxId: string) => void)
	| undefined;
let trash: EmptyTrashState | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
	deleteMessages = undefined;
	moveMessages = undefined;
	trash = undefined;
	__resetFatalError();
});

const CONFIG = {
	accounts: [
		{
			accountId: ACCOUNT,
			email: "you@example.com",
			folderAppointments: [
				{ role: "Trash", mailboxId: TRASH, source: "Proposed" },
			],
		},
	],
};

/** Fresh every call — a `Response` body can only be read once. */
const refusal = (): Response =>
	new Response(
		JSON.stringify({
			status: 409,
			message: "Nobody has confirmed which folder is this account's Trash",
			code: "folder_role_unresolved",
			details: { reason: "unconfirmed", role: "Trash", accountId: ACCOUNT },
		}),
		{ status: 409, headers: { "content-type": "application/json" } },
	);

/** The move gate's own coded 409: the row's folder and uid disagree (#665). */
const unsettled = (): Response =>
	new Response(
		JSON.stringify({
			status: 409,
			message:
				"Message msg-1 was not acted on: its folder and uid do not name the same message",
			code: "message_placement_unsettled",
			details: { accountId: ACCOUNT, messageId: "msg-1", reason: "in_flight" },
		}),
		{ status: 409, headers: { "content-type": "application/json" } },
	);

const broken = (): Response =>
	new Response(JSON.stringify({ message: "boom" }), {
		status: 500,
		headers: { "content-type": "application/json" },
	});

const Probe = () => {
	const deletion = useDeleteMessages({
		mailboxId: INBOX,
	});
	deleteMessages = (ids) =>
		deletion.deleteMessages(
			ids.map((id) => ({ id, mailboxId: INBOX, accountId: ACCOUNT })),
		);
	deleteFrom = (mailboxIds) =>
		deletion.deleteMessages(
			mailboxIds.map((mailboxId) => ({
				id: `in-${mailboxId}`,
				mailboxId,
				accountId: ACCOUNT,
			})),
		);
	const move = useMoveMessages({ mailboxId: INBOX });
	moveMessages = (ids, destinationMailboxId) =>
		move.moveMessages(
			ids.map((id) => ({ id, mailboxId: INBOX })),
			destinationMailboxId,
		);
	trash = useEmptyTrash({ accountId: ACCOUNT, mailboxId: TRASH });
	return null;
};

/** The client `shell/index.tsx` builds: the real global escalation sink. */
const appQueryClient = (): QueryClient =>
	new QueryClient({
		defaultOptions: {
			queries: { retry: false },
			mutations: { retry: false },
		},
	});

const settle = async (): Promise<void> => {
	if (!harness) throw new Error("nothing mounted");
	for (let round = 0; round < 40; round += 1) {
		await harness.flush();
		await harness.wait(0);
	}
};

const STALE_TRASH = {
	accounts: [
		{
			...CONFIG.accounts[0],
			folderAppointments: [
				{ role: "Trash", mailboxId: "mbx-picked", source: "Stale" },
			],
		},
	],
};

const mount = async (respond: (path: string) => unknown): Promise<void> => {
	http = mockFetch((call) => respond(call.path));
	harness = createDomHarness({ queryClient: appQueryClient() });
	await harness.renderAsync(
		createElement(
			QueryClientProvider,
			{ client: harness.queryClient as never },
			createElement(
				ErrorBannerProvider,
				null,
				createElement(
					RoleAppointmentPromptProvider,
					null,
					createElement(
						BulkRunProvider,
						null,
						createElement(DeleteConfirmProvider, null, createElement(Probe)),
					),
				),
			),
		),
	);
	await settle();
};

const responder =
	(endpoint: string, answer: () => Response) =>
	(path: string): unknown => {
		if (path.endsWith("/config")) return CONFIG;
		if (path.endsWith(endpoint)) return answer();
		return {};
	};

describe("a delete refused for its folder role", () => {
	it("opens the appointment prompt without taking the screen", async () => {
		await mount(responder("/messages/delete", refusal));

		await act(async () => {
			deleteMessages?.(["msg-1"]);
		});
		await settle();

		assert.match(harness?.text() ?? "", /Confirm this account's Trash folder/);
		assert.equal(
			getCurrentFatalError(),
			null,
			"a refusal the prompt answers is not a fatal error",
		);
	});

	it("shows a 500 beside the delete", async () => {
		await mount(responder("/messages/delete", broken));

		await act(async () => {
			deleteMessages?.(["msg-1"]);
		});
		await settle();

		assert.equal(getCurrentFatalError(), null);
		assert.match(harness?.text() ?? "", /may not have been (deleted|moved)/);
	});
});

describe("a move refused for an unsettled placement", () => {
	it("states the wait in a banner without taking the screen", async () => {
		await mount(responder("/messages/move", unsettled));

		await act(async () => {
			moveMessages?.(["msg-1"], ARCHIVE);
		});
		await settle();

		assert.equal(
			getCurrentFatalError(),
			null,
			"a refusal the banner answers is not a fatal error",
		);
		assert.match(harness?.text() ?? "", /Couldn't move this message yet/);
		assert.match(harness?.text() ?? "", /Try again in a moment/);
	});

	it("shows a 500 beside the move", async () => {
		await mount(responder("/messages/move", broken));

		await act(async () => {
			moveMessages?.(["msg-1"], ARCHIVE);
		});
		await settle();

		assert.equal(getCurrentFatalError(), null);
		assert.match(harness?.text() ?? "", /may not have been (deleted|moved)/);
	});
});

it("says in its own words that a delete or a move got no answer", async () => {
	for (const [path, send] of [
		["/messages/delete", () => deleteMessages?.(["msg-1"])],
		["/messages/move", () => moveMessages?.(["msg-1"], ARCHIVE)],
	] as const) {
		await mount(
			responder(path, () => {
				throw new TypeError("Failed to fetch");
			}),
		);
		await act(async () => {
			send();
		});
		await settle();
		const text = harness?.text() ?? "";
		assert.match(text, /This message may not have been (deleted|moved)/);
		assert.match(text, /Remit got no answer\./);
		assert.doesNotMatch(text, /Failed to fetch/);
		assert.ok(harness?.query('[role="status"][data-slot="alert"]'), "amber");
		harness?.close();
		http?.restore();
	}
});

describe("trying again after a failure", () => {
	it("never erases mail nobody agreed to erase", async () => {
		await mount(responder("/messages/delete", broken));
		await act(async () => {
			deleteMessages?.(["msg-1"]);
		});
		await settle();
		harness?.click(harness.byText("button", "Try again"));
		await settle();
		assert.equal(http?.to("/messages/delete").length, 1);
		assert.deepEqual(http?.to("/messages/move")[0]?.body, {
			messageIds: ["msg-1"],
			destinationMailboxId: TRASH,
			expectedMailboxId: INBOX,
		});
	});

	it("asks for a Trash folder when the chosen one is gone", async () => {
		let answer = broken;
		await mount((path) => responder("/messages/delete", answer)(path));
		await act(async () => {
			deleteMessages?.(["msg-1"]);
		});
		await settle();
		harness?.queryClient.setQueryData(
			configOperationsGetConfigQueryKey(),
			STALE_TRASH as never,
		);
		answer = refusal;
		harness?.click(harness.byText("button", "Try again"));
		await settle();
		assert.equal(http?.to("/messages/move").length, 0);
		assert.deepEqual(http?.to("/messages/delete")[1]?.body, {
			messageIds: ["msg-1"],
			permanent: false,
			expectedMailboxId: INBOX,
		});
		assert.match(harness?.text() ?? "", /Confirm this account's Trash folder/);
	});

	it("offers every folder of a failed delete again", async () => {
		await mount((path) =>
			path.includes("/messages/")
				? broken()
				: responder("/messages/delete", broken)(path),
		);
		await act(async () => {
			deleteFrom?.([INBOX, ARCHIVE]);
		});
		await settle();
		harness?.click(harness.byText("button", "Try again"));
		await settle();
		assert.deepEqual(
			http
				?.to("/messages/move")
				.map(({ body }) => (body as { messageIds: string[] }).messageIds),
			[[`in-${INBOX}`], [`in-${ARCHIVE}`]],
		);
		assert.match(harness?.text() ?? "", /1 more after this one/);
	});

	it("names all mail a failed delete or move left, not only the first call's", async () => {
		const many = Array.from({ length: 230 }, (_, index) => `msg-${index}`);
		for (const [path, send, title] of [
			["/messages/delete", () => deleteMessages?.(many), "deleted"],
			["/messages/move", () => moveMessages?.(many, ARCHIVE), "moved"],
		] as const) {
			let up = false;
			await mount((called) =>
				up && called.endsWith("/messages/move")
					? { successCount: 100, failureCount: 0 }
					: responder(path, broken)(called),
			);
			await act(async () => {
				send();
			});
			await settle();
			assert.match(
				harness?.text() ?? "",
				new RegExp(`230 messages may not have been ${title}`),
			);
			up = true;
			http?.calls.splice(0);
			harness?.click(harness.byText("button", "Try again"));
			await settle();
			assert.deepEqual(
				// Trash is known here, so the delete is sent again as a move.
				http
					?.to("/messages/move")
					.flatMap(({ body }) => (body as { messageIds: string[] }).messageIds),
				many,
			);
			assert.doesNotMatch(harness?.text() ?? "", /may not have been/);
			harness?.close();
			http?.restore();
		}
	});

	it("knows mail a delete already put in Trash, and still names mail that is elsewhere", async () => {
		for (const [inTrash, left] of [
			[true, /^(?!.*Couldn't)/s],
			[false, /Couldn't delete this message yet/],
		] as const) {
			await mount((path) => {
				if (path.endsWith("/messages/move"))
					return inTrash
						? { successCount: 1, failureCount: 0 }
						: { successCount: 0, failureCount: 1 };
				return responder("/messages/delete", broken)(path);
			});
			harness?.queryClient.setQueryData(
				configOperationsGetConfigQueryKey(),
				CONFIG as never,
			);
			await act(async () => {
				deleteMessages?.(["msg-1"]);
			});
			await settle();
			assert.equal(http?.to("/messages/move").length, 0);
			harness?.click(harness.byText("button", "Try again"));
			await settle();
			// Sent again as a move: a delete refuses mail that is in Trash already.
			assert.equal(http?.to("/messages/delete").length, 1);
			assert.deepEqual(http?.to("/messages/move")[0]?.body, {
				messageIds: ["msg-1"],
				destinationMailboxId: TRASH,
				expectedMailboxId: INBOX,
			});
			assert.match(harness?.text() ?? "", left);
			harness?.close();
			http?.restore();
		}
	});

	it("moves only what is still in the folder it came from", async () => {
		await mount(responder("/messages/move", broken));
		await act(async () => {
			moveMessages?.(["msg-1"], ARCHIVE);
		});
		await settle();
		harness?.click(harness.byText("button", "Try again"));
		await settle();
		assert.deepEqual(http?.to("/messages/move")[1]?.body, {
			messageIds: ["msg-1"],
			destinationMailboxId: ARCHIVE,
			expectedMailboxId: INBOX,
		});
	});

	it("keeps a failed move of the same mail to each folder", async () => {
		await mount(responder("/messages/move", broken));
		await act(async () => {
			moveMessages?.(["msg-1"], TRASH);
			moveMessages?.(["msg-1"], ARCHIVE);
		});
		await settle();
		assert.match(harness?.text() ?? "", /1 more after this one/);
	});
});

describe("an empty Trash refused for its folder role", () => {
	it("states the refusal in the pane without taking the screen", async () => {
		await mount(responder("/trash/empty", refusal));

		await act(async () => {
			trash?.emptyTrash();
		});
		await settle();

		assert.equal(trash?.refusal?.reason, "unconfirmed");
		assert.equal(getCurrentFatalError(), null);
	});
});
