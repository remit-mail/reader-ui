/**
 * Mail that somebody marks unread while it is open stays unread, on the app's
 * own routes and query client. Opening it again later reads it as usual.
 */

import assert from "node:assert/strict";
import { mock, type TestContext, test } from "node:test";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, createElement } from "react";
import { MARK_READ_DELAY_MS } from "../../hooks/useMarkAsRead";
import { noopTelemetry } from "../../lib/telemetry";
import { OPEN_THREAD } from "../../lib/thread-list-cache";
import { createShellQueryClient } from "../../shell/query-client";
import { createDomHarness } from "../../test-support/dom";
import {
	makeAccount,
	makeConfig,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
	makeUserSettings,
} from "../../test-support/fixtures";
import { httpError, mockFetch } from "../../test-support/http";

// The router reads `self` at construction, and jsdom has no layout.
(globalThis as { self?: typeof globalThis }).self ??= globalThis;
globalThis.scrollTo = () => {};
globalThis.ResizeObserver = class {
	observe() {}
	unobserve() {}
	disconnect() {}
};
Object.defineProperty(HTMLElement.prototype, "clientWidth", {
	configurable: true,
	get: () => 1600,
});
globalThis.__REMIT_CONFIG__ = {
	apiUrl: "http://localhost",
	updateMode: "managed",
};
const { createAppRouter } = await import("../../router");

const UNIFIED = "/mail/inbox";
const MAILBOX = "/mail/inbox-1";

interface Mail {
	id: string;
	isRead: boolean;
	threadId?: string;
}

/** Opens the last mail of `mails` in `list`, on a server that keeps its marks. */
const openMail = async (
	t: TestContext,
	list: string,
	mails: Mail[],
	openThread?: Promise<void>,
) => {
	mock.timers.enable({
		apis: ["setTimeout", "setInterval", "Date"],
		now: 1e12,
	});
	const messages = mails.map(({ id, isRead, threadId = "thread-1" }, index) =>
		makeThreadMessage({
			messageId: id,
			threadId,
			mailboxId: "inbox-1",
			fromName: `Sender ${id}`,
			sentDate: 1e12 + index,
			isRead,
		}),
	);
	const server = {
		/** Answers a mark instead of keeping it. */
		refuse: undefined as (() => Response | Promise<Response>) | undefined,
		/** Keeps the answer to a mark open until it ends. */
		openMark: undefined as Promise<void> | undefined,
		/** Keeps every conversation's answer open until it ends. */
		openThread,
		/** Gives a conversation's newest mail alone, and the rest once this ends. */
		openOlder: undefined as Promise<void> | undefined,
	};
	const http = mockFetch(async ({ url, path, method, body }) => {
		if (path === "/config")
			return makeConfig([makeAccount({ accountId: "acc-1" })]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar")
			return makeSidebar([
				makeMailbox({ mailboxId: "inbox-1", fullPath: "INBOX" }),
			]);
		if (path === "/messages/flags") {
			if (server.refuse) return server.refuse();
			const marked = new Set(body?.messageIds as string[]);
			for (const [index, message] of messages.entries())
				if (marked.has(message.messageId))
					messages[index] = { ...message, isRead: body?.isRead === true };
			await server.openMark;
			return { successCount: 1, failureCount: 0 };
		}
		const [, resource, id, rest] = path.split("/");
		if (resource === "threads" && rest === "messages") {
			await server.openThread;
			const items = messages.filter(({ threadId }) => threadId === id);
			const asked = new URL(url).searchParams;
			if (asked.get("order") === "desc") items.reverse();
			if (!server.openOlder) return { items };
			if (!asked.has("continuationToken"))
				return { items: items.slice(0, 1), continuationToken: "older" };
			await server.openOlder;
			return { items: items.slice(1) };
		}
		if (path.endsWith("/threads"))
			return { items: messages, count: messages.length };
		if (resource === "messages" && id && !rest)
			return {
				message: { messageId: id, mailboxId: "inbox-1" },
				envelope: { from: [], to: [], cc: [], bcc: [], replyTo: [] },
				flags: [],
				references: [],
				bodyParts: [],
			};
		if (method === "POST") return { successCount: 1, failureCount: 0 };
		return { items: [] };
	});

	const addressOf = (id: string) => {
		const message = messages.find(({ messageId }) => messageId === id);
		return `${list}/${message?.threadId}/${id}`;
	};
	const last = mails[mails.length - 1].id;
	const queryClient = createShellQueryClient(false);
	const router = createAppRouter(
		queryClient,
		noopTelemetry,
		createMemoryHistory({ initialEntries: [addressOf(last)] }),
	);
	const dom = createDomHarness({ queryClient, viewportWidth: 1600 });
	t.after(() => {
		dom.close();
		http.restore();
		mock.timers.reset();
	});

	const advance = async (ms: number) => {
		act(() => mock.timers.tick(ms));
		for (let turn = 0; turn < 20; turn += 1)
			await act(async () => {
				await new Promise((resolve) => setImmediate(resolve));
				mock.timers.tick(1);
			});
	};
	/** The marks the app sent since the last call, by mail. */
	let told = 0;
	const marks = () => {
		const sent = http.to("/messages/flags").slice(told);
		told += sent.length;
		return sent.map(({ body }) => [body?.isRead, body?.messageIds]);
	};
	const card = (id: string) => {
		const cards = dom.query('[data-testid="conversation-messages"]')?.children;
		const found = [...(cards ?? [])].find((one) =>
			one.textContent?.includes(`Sender ${id}`),
		);
		assert.ok(found, `${id} is in the conversation`);
		return found;
	};

	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	await advance(500);
	if (!openThread) assert.ok(card(last));

	return {
		server,
		advance,
		marks,
		/** The open conversation is asked for again, as after new mail. */
		refetch: async () => {
			await act(() => queryClient.invalidateQueries({ queryKey: OPEN_THREAD }));
			await advance(0);
		},
		/** Long enough to read the mail. */
		keepOpen: async () => {
			await advance(MARK_READ_DELAY_MS);
			await advance(MARK_READ_DELAY_MS);
		},
		go: async (id?: string) => {
			act(() => router.history.push(id ? addressOf(id) : list));
			await advance(0);
		},
		toggle: async (id: string) => {
			const header = card(id).querySelector("[aria-expanded]");
			assert.ok(header, "the card opens and closes");
			dom.click(header);
			await advance(0);
		},
		byMenu: async (id: string) => {
			const more = card(id).querySelector('[aria-label="More actions"]');
			assert.ok(more, "the mail has a menu");
			dom.click(more);
			await advance(0);
			dom.click(dom.byText('[role="menuitem"]', "Mark as unread"));
			await advance(0);
		},
		byKey: async () => {
			dom.dispatch(
				dom.window,
				new dom.window.KeyboardEvent("keydown", { key: "u", bubbles: true }),
			);
			await advance(0);
		},
	};
};

const READ: Mail[] = [{ id: "m1", isRead: true }];
const UNREAD: Mail[] = [{ id: "m1", isRead: false }];

for (const list of [UNIFIED, MAILBOX]) {
	for (const way of ["byMenu", "byKey"] as const) {
		test(`${list}: a read mail marked unread ${way} stays unread while it is open`, async (t) => {
			const mail = await openMail(t, list, READ);
			await mail[way]("m1");
			assert.deepEqual(mail.marks(), [[false, ["m1"]]]);

			await mail.keepOpen();
			assert.deepEqual(mail.marks(), []);
			await mail.refetch();
			await mail.keepOpen();
			assert.deepEqual(mail.marks(), [], "after new mail");
		});

		test(`${list}: a mail marked unread ${way} is read when it is opened again`, async (t) => {
			const mail = await openMail(t, list, [
				{ id: "m2", isRead: true, threadId: "thread-2" },
				...READ,
			]);
			const reopen = async (how: string, close: () => Promise<void>) => {
				await mail[way]("m1");
				await close();
				await mail.keepOpen();
				assert.deepEqual(
					mail.marks(),
					[
						[false, ["m1"]],
						[true, ["m1"]],
					],
					how,
				);
			};
			await reopen("collapsed", async () => {
				await mail.toggle("m1");
				await mail.toggle("m1");
			});
			await reopen("after the list", async () => {
				await mail.go();
				await mail.go("m1");
			});
			await reopen("after another mail", async () => {
				await mail.go("m2");
				await mail.go("m1");
			});
			const answer = Promise.withResolvers<void>();
			mail.server.openMark = answer.promise;
			await reopen("the answer came while another mail was open", async () => {
				await mail.go("m2");
				mail.server.openMark = undefined;
				answer.resolve();
				await mail.advance(0);
				await mail.go("m1");
			});
		});
	}

	test(`${list}: marked read and unread again before the three seconds are over`, async (t) => {
		const mail = await openMail(t, list, UNREAD);
		// The conversation is slower than the list, so it never shows the mail read.
		const slow = Promise.withResolvers<void>();
		mail.server.openThread = slow.promise;
		await mail.byKey();
		await mail.byKey();
		slow.resolve();
		assert.deepEqual(mail.marks(), [
			[true, ["m1"]],
			[false, ["m1"]],
		]);

		await mail.keepOpen();
		assert.deepEqual(mail.marks(), []);
	});
}

test("an unread mail is read after three seconds, and stays unread when marked so after that", async (t) => {
	const mail = await openMail(t, UNIFIED, UNREAD);
	assert.deepEqual(mail.marks(), [], "a glance");
	await mail.keepOpen();
	assert.deepEqual(mail.marks(), [[true, ["m1"]]]);

	await mail.byMenu("m1");
	await mail.keepOpen();
	assert.deepEqual(mail.marks(), [[false, ["m1"]]]);
});

test("a mail marked unread while its conversation loads stays unread", async (t) => {
	const loading = Promise.withResolvers<void>();
	const mail = await openMail(t, UNIFIED, READ, loading.promise);
	await mail.byKey();
	loading.resolve();
	await mail.advance(0);
	await mail.keepOpen();
	assert.deepEqual(mail.marks(), [[false, ["m1"]]]);
});

test("an old mail marked unread while it is still on its way stays unread", async (t) => {
	const mail = await openMail(t, MAILBOX, [
		{ id: "m1", isRead: true },
		{ id: "m2", isRead: true },
		{ id: "m3", isRead: true, threadId: "thread-2" },
	]);
	const older = Promise.withResolvers<void>();
	mail.server.openOlder = older.promise;
	await mail.go("m1");
	await mail.byKey();
	assert.deepEqual(mail.marks(), []);
	older.resolve();
	await mail.advance(0);
	assert.deepEqual(mail.marks(), [[false, ["m2", "m1"]]]);

	await mail.keepOpen();
	assert.deepEqual(mail.marks(), []);
});

test("one mail of a conversation stays unread until it is closed and opened again", async (t) => {
	const mail = await openMail(t, UNIFIED, [
		{ id: "m1", isRead: false },
		{ id: "m2", isRead: true },
	]);
	await mail.byMenu("m2");
	await mail.toggle("m1");
	await mail.keepOpen();
	assert.deepEqual(mail.marks(), [
		[false, ["m2"]],
		[true, ["m1"]],
	]);

	await mail.toggle("m2");
	await mail.toggle("m2");
	await mail.keepOpen();
	assert.deepEqual(mail.marks(), [[true, ["m2"]]]);
});

test("a closed mail marked unread with its conversation is read once it is opened", async (t) => {
	const mail = await openMail(t, MAILBOX, [
		{ id: "m1", isRead: true },
		{ id: "m2", isRead: true },
	]);
	await mail.byKey();
	assert.deepEqual(mail.marks(), [[false, ["m2", "m1"]]]);

	await mail.toggle("m1");
	await mail.keepOpen();
	assert.deepEqual(mail.marks(), [[true, ["m1"]]]);
});

for (const way of ["byMenu", "byKey"] as const) {
	test(`a mark ${way} that the server refuses, at once or late, is followed by no other`, async (t) => {
		const mail = await openMail(t, UNIFIED, READ);
		mail.server.refuse = () => httpError(500);
		await mail[way]("m1");
		await mail.keepOpen();
		assert.deepEqual(mail.marks(), [[false, ["m1"]]]);

		const late = Promise.withResolvers<Response>();
		mail.server.refuse = () => late.promise;
		await mail[way]("m1");
		await mail.advance(MARK_READ_DELAY_MS);
		late.resolve(httpError(500));
		await mail.keepOpen();
		assert.deepEqual(mail.marks(), [[false, ["m1"]]]);
	});
}
