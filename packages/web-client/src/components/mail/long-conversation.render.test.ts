/**
 * A conversation longer than one page of the server (#305): its newest mail comes
 * first, the rest follows, and an action on the conversation takes all of it. The
 * server here pages as the real one does.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { act, createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import { OPEN_THREAD } from "../../lib/thread-list-cache";
import {
	createAppRouter,
	createDomHarness,
	createMemoryHistory,
	RouterProvider,
} from "../../test-support/browser-app";
import type { DomHarness, DomOptions } from "../../test-support/dom";
import {
	makeAccount,
	makeConfig,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
	makeUserSettings,
} from "../../test-support/fixtures";
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";
import {
	describedMessage,
	settle,
	THREAD_ID,
} from "../../test-support/intelligence-surface";

const PAGE = 100;
const DESKTOP: DomOptions = { viewportWidth: 1400 };
const PHONE: DomOptions = {
	viewportWidth: 390,
	pointer: "coarse",
	orientation: "portrait",
};

const account = makeAccount({
	accountId: "acc-1",
	lastSyncAt: Date.now(),
	folderAppointments: [
		{ role: "Inbox", mailboxId: "inbox", source: "Appointed" },
		{ role: "Trash", mailboxId: "trash", source: "Appointed" },
		{ role: "Archive", mailboxId: "archive", source: "Appointed" },
		{ role: "Junk", mailboxId: "junk", source: "Appointed" },
	],
});
const folders = [
	"inbox",
	"trash",
	"archive",
	"junk",
	"invoices",
	"projects",
].map((mailboxId) =>
	makeMailbox({
		mailboxId,
		fullPath: mailboxId === "inbox" ? "INBOX" : mailboxId,
	}),
);

let harness: DomHarness | undefined;
let http: HttpMock | undefined;
/** The folder each mail is in on the server, oldest mail first. */
let folderOf: Map<string, string>;
/** What the server does with a request for a later page. */
let laterPage: () => unknown;
/** What it does with a request for the first one. */
let firstPage: () => unknown;
let router: ReturnType<typeof createAppRouter>;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
});

const mail = (n: number) => `mail-${n}`;

const rows = () =>
	[...folderOf].map(([messageId, mailboxId], index) =>
		makeThreadMessage({
			messageId,
			threadMessageId: `row-${messageId}`,
			mailboxId,
			accountId: "acc-1",
			threadId: THREAD_ID,
			fromName: `Sender ${index + 1}`,
			sentDate: 1_767_225_600_000 + index * 60_000,
			isRead: true,
		}),
	);

interface Conversation {
	length: number;
	opened: string;
	/** The folder all of its mail is in, which is also the list it is opened from. */
	folder?: string;
}

const startOpening = async (
	options: DomOptions,
	{ length, opened, folder = "inbox" }: Conversation,
) => {
	folderOf = new Map(
		Array.from({ length }, (_, index) => [mail(index + 1), folder]),
	);
	const listed = rows().filter(({ messageId }) => messageId === opened);
	laterPage = () => undefined;
	firstPage = () => undefined;
	http = mockFetch(async ({ path, body, url }) => {
		if (path === "/config") return makeConfig([account]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar(folders);
		const { messageIds = [], ...move } = (body ?? {}) as {
			messageIds?: string[];
			destinationMailboxId?: string;
			expectedMailboxId?: string;
		};
		assert.ok(messageIds.length <= PAGE, "the server takes 100 at a time");
		if (path === "/messages/move" || path === "/messages/delete") {
			const taken = messageIds.filter(
				(id) =>
					(move.expectedMailboxId ?? folderOf.get(id)) === folderOf.get(id),
			);
			for (const id of taken)
				folderOf.set(id, move.destinationMailboxId ?? "trash");
			return {
				successCount: taken.length,
				failureCount: messageIds.length - taken.length,
			};
		}
		if (path.endsWith(`/threads/${THREAD_ID}/messages`)) {
			const asked = new URL(url).searchParams;
			const all = rows();
			if (asked.get("order") === "desc") all.reverse();
			const from = Number(asked.get("continuationToken") ?? 0);
			const answer = await (from > 0 ? laterPage() : firstPage());
			const to = from + PAGE;
			return (
				answer ?? {
					items: all.slice(from, to),
					continuationToken: to <= all.length ? String(to) : undefined,
				}
			);
		}
		if (messageIds.length > 0)
			return { successCount: messageIds.length, failureCount: 0 };
		if (path.includes("/messages/")) return describedMessage;
		return { items: path.includes("/threads") ? listed : [] };
	});
	const mounted = createDomHarness(options);
	harness = mounted;
	router = createAppRouter(
		mounted.queryClient,
		noopTelemetry,
		createMemoryHistory({
			initialEntries: [`/mail/${folder}/${THREAD_ID}/${opened}`],
		}),
	);
	await router.load();
	mounted.renderApp(createElement(RouterProvider, { router }));
	return mounted;
};

const openConversation = async (
	options: DomOptions,
	conversation: Conversation,
) => {
	const mounted = await startOpening(options, conversation);
	await mounted.waitFor(() => senders(mounted).length > 0, "a mail", 10_000);
	return mounted;
};

/** Who sent the mails on screen, from the top down. */
const senders = (mounted: DomHarness): string[] =>
	mounted
		.queryAll('[data-testid="conversation-messages"] > div')
		.map((row) => row.textContent?.match(/Sender \d+/)?.[0] ?? "");

const shows = (mounted: DomHarness, count: number) =>
	mounted.waitFor(
		() => senders(mounted).length === count,
		`${count} mails`,
		10_000,
	);

const fromNewest = (newest: number, oldest: number) =>
	Array.from(
		{ length: newest - oldest + 1 },
		(_, index) => `Sender ${newest - index}`,
	);

const inFolder = (folder: string) =>
	[...folderOf.values()].filter((mailboxId) => mailboxId === folder).length;

const moveConversation = async (mounted: DomHarness, folder: string) => {
	mounted.click(mounted.byLabel("Move to mailbox"));
	await settle(mounted);
	mounted.click(mounted.byText('[role="treeitem"], [role="option"]', folder));
	mounted.click(mounted.byText("button", `Move to ${folder}`));
	await settle(mounted);
};

/** How many mails each request took. */
const batches = (path: string) =>
	http
		?.to(path)
		.map(({ body }) => (body as { messageIds: string[] }).messageIds.length);

const press = (mounted: DomHarness, key: string) =>
	mounted.dispatch(
		mounted.window,
		new mounted.window.KeyboardEvent("keydown", { key, bubbles: true }),
	);

/** Holds later pages back until the returned function lets them through. */
const holdLaterPages = () => {
	const held = Promise.withResolvers<void>();
	laterPage = () => held.promise;
	return held.resolve;
};

describe("a conversation of 130 mails", () => {
	for (const [width, options] of [
		["a phone", PHONE],
		["a desktop", DESKTOP],
	] as const)
		it(`shows the newest at once on ${width}, and the others after it`, async () => {
			const opening = openConversation(options, {
				length: 130,
				opened: mail(130),
			});
			const release = holdLaterPages();
			const mounted = await opening;

			assert.deepEqual(senders(mounted), fromNewest(130, 31));

			release();
			await shows(mounted, 130);
			assert.deepEqual(senders(mounted), fromNewest(130, 1));
			assert.equal(mounted.query("[data-testid=load-more]"), null);
		});

	it("opens the old mail that its address says, and the phone's bar acts on it", async () => {
		const mounted = await openConversation(PHONE, {
			length: 130,
			opened: mail(7),
		});
		await shows(mounted, 130);
		await settle(mounted);

		assert.ok(mounted.byLabel("More for the email from Sender 7"));
		mounted.click(mounted.byText("button", "Trash"));
		await settle(mounted);

		assert.equal(folderOf.get(mail(7)), "trash");
		assert.equal(inFolder("trash"), 1);
	});

	it("is moved whole, also when the move is asked for before all of it is there", async () => {
		const opening = openConversation(DESKTOP, {
			length: 130,
			opened: mail(130),
		});
		const release = holdLaterPages();
		const mounted = await opening;
		assert.match(mounted.text(), /100\+ messages/);

		await moveConversation(mounted, "projects");
		assert.equal(inFolder("projects"), 0);
		release();

		await mounted.waitFor(
			() => inFolder("projects") === 130,
			"all 130 moved",
			5_000,
		);
		await settle(mounted);
		assert.doesNotMatch(mounted.text(), /Couldn't/);
	});

	it("shows which action waits, and takes no second one until it is done", async () => {
		const opening = openConversation(DESKTOP, {
			length: 130,
			opened: mail(130),
			folder: "projects",
		});
		const release = holdLaterPages();
		const mounted = await opening;
		const isOff = (label: string) =>
			(mounted.byLabel(label) as HTMLButtonElement).disabled;
		assert.equal(isOff("Move to mailbox"), false);

		await moveConversation(mounted, "invoices");
		assert.ok(
			mounted.byLabel("Move to mailbox").querySelector("[data-slot=spinner]"),
		);
		assert.equal(isOff("Move to mailbox"), true);
		assert.equal(isOff("Move to Trash"), true);
		press(mounted, "#");
		release();

		await mounted.waitFor(() => inFolder("invoices") === 130, "130", 5_000);
		await settle(mounted);
		assert.equal(batches("/messages/delete")?.length, 0);
		assert.doesNotMatch(mounted.text(), /Couldn't/);
	});

	it("is deleted whole, once, however often Delete is pressed", async () => {
		const opening = openConversation(DESKTOP, {
			length: 130,
			opened: mail(130),
		});
		const release = holdLaterPages();
		const mounted = await opening;

		mounted.click(mounted.byLabel("Move to Trash"));
		mounted.click(mounted.byLabel("Move to Trash"));
		release();

		await mounted.waitFor(
			() => inFolder("trash") === 130,
			"all 130 deleted",
			5_000,
		);
		await settle(mounted);
		assert.deepEqual(batches("/messages/delete"), [100, 30]);
	});

	it("is deleted once by a click and a key together", async () => {
		const opening = openConversation(DESKTOP, {
			length: 130,
			opened: mail(130),
			folder: "projects",
		});
		const release = holdLaterPages();
		const mounted = await opening;

		mounted.click(mounted.byLabel("Move to Trash"));
		press(mounted, "#");
		release();

		await mounted.waitFor(() => inFolder("trash") === 130, "130", 5_000);
		await settle(mounted);
		assert.deepEqual(batches("/messages/delete"), [100, 30]);
	});

	it("is marked unread and then deleted when both are asked for while it loads", async () => {
		const opening = openConversation(DESKTOP, {
			length: 130,
			opened: mail(130),
			folder: "projects",
		});
		const release = holdLaterPages();
		const mounted = await opening;

		press(mounted, "u");
		press(mounted, "#");
		release();

		await mounted.waitFor(() => inFolder("trash") === 130, "130", 5_000);
		await settle(mounted);
		assert.deepEqual(batches("/messages/flags"), [100, 30]);
		assert.deepEqual(batches("/messages/delete"), [100, 30]);
		assert.doesNotMatch(mounted.text(), /Couldn't/);
	});

	it("is deleted whole when Delete comes before its first page", async () => {
		const opening = startOpening(DESKTOP, {
			length: 130,
			opened: mail(130),
			folder: "projects",
		});
		const held = Promise.withResolvers<void>();
		firstPage = () => held.promise;
		const mounted = await opening;
		await mounted.waitFor(
			() => mounted.queryAll('[aria-label="Move to Trash"]').length > 0,
			"the toolbar",
			10_000,
		);
		await settle(mounted);
		assert.equal(senders(mounted).length, 0);

		mounted.click(mounted.byLabel("Move to Trash"));
		await settle(mounted);
		assert.equal(inFolder("trash"), 0);
		held.resolve();

		await mounted.waitFor(() => inFolder("trash") === 130, "130", 5_000);
	});

	it("leaves mail that was filed elsewhere, also when the person has left while it loaded", async () => {
		const opening = openConversation(DESKTOP, {
			length: 130,
			opened: mail(130),
			folder: "projects",
		});
		const release = holdLaterPages();
		const mounted = await opening;
		folderOf.set(mail(120), "invoices");
		mounted.queryClient.invalidateQueries({ queryKey: OPEN_THREAD });
		await settle(mounted);

		await moveConversation(mounted, "archive");
		press(mounted, "Escape");
		await settle(mounted);
		assert.equal(router.state.location.pathname, "/mail/projects");
		release();

		await mounted.waitFor(() => inFolder("archive") >= 129, "129", 5_000);
		await settle(mounted);
		assert.equal(folderOf.get(mail(120)), "invoices");
	});

	it("leaves a person where they went while it loaded", async () => {
		const opening = openConversation(DESKTOP, {
			length: 130,
			opened: mail(130),
		});
		const release = holdLaterPages();
		const mounted = await opening;

		mounted.click(mounted.byLabel("Move to Trash"));
		await act(() => router.navigate({ to: "/settings/appearance" }));
		await settle(mounted);
		release();

		await mounted.waitFor(() => inFolder("trash") === 130, "130", 5_000);
		await settle(mounted);
		assert.equal(router.state.location.pathname, "/settings/appearance");
	});

	for (const when of ["while it loads", "while the question is there"])
		it(`in Trash is no longer asked about when the person opens another conversation ${when}`, async () => {
			const opening = openConversation(DESKTOP, {
				length: 130,
				opened: mail(130),
				folder: "trash",
			});
			const release = holdLaterPages();
			const mounted = await opening;
			const isAsked = () =>
				mounted.text().includes("Permanently delete 130 messages?");
			const open = async (path: string) => {
				await act(() => router.navigate({ to: `/mail/trash/${path}` }));
				await settle(mounted);
			};

			mounted.click(mounted.byLabel("Move to Trash"));
			if (when === "while the question is there") {
				release();
				await mounted.waitFor(isAsked, "the question", 5_000);
			}
			await open("another-thread/another-mail");
			release();
			await settle(mounted);
			assert.equal(isAsked(), false);

			await open(`${THREAD_ID}/${mail(130)}`);
			await shows(mounted, 130);
			assert.equal(isAsked(), false);
			assert.equal(batches("/messages/delete")?.length, 0);
		});

	it("leaves an old mail in the folder it was put in after it was opened", async () => {
		const mounted = await openConversation(DESKTOP, {
			length: 130,
			opened: mail(130),
		});
		await shows(mounted, 130);
		folderOf.set(mail(3), "invoices");
		mounted.queryClient.invalidateQueries({ queryKey: OPEN_THREAD });
		await settle(mounted);

		await moveConversation(mounted, "projects");
		await mounted.waitFor(
			() => inFolder("projects") === 129,
			"the rest",
			5_000,
		);

		assert.equal(folderOf.get(mail(3)), "invoices");
		await settle(mounted);
		assert.match(mounted.text(), /Couldn't move 1 of 130 messages/);
	});

	it("leaves an old mail that was moved while its row still said the old folder", async () => {
		const opening = openConversation(PHONE, { length: 130, opened: mail(7) });
		folderOf.set(mail(7), "invoices");
		const mounted = await opening;
		await shows(mounted, 130);
		await settle(mounted);

		mounted.click(mounted.byText("button", "Archive"));
		await settle(mounted);

		assert.equal(folderOf.get(mail(7)), "invoices");
		assert.match(mounted.text(), /Couldn't move this message/);
	});

	it("is marked unread whole", async () => {
		const mounted = await openConversation(DESKTOP, {
			length: 130,
			opened: mail(130),
			folder: "projects",
		});
		await shows(mounted, 130);

		press(mounted, "u");
		await settle(mounted);

		assert.deepEqual(batches("/messages/flags"), [100, 30]);
	});

	it("is taken out of Spam whole, once, however often Not spam is pressed", async () => {
		const opening = openConversation(DESKTOP, {
			length: 130,
			opened: mail(130),
			folder: "junk",
		});
		const release = holdLaterPages();
		const mounted = await opening;
		press(mounted, "i");
		await settle(mounted);

		mounted.click(mounted.byText("button", "Not spam"));
		mounted.click(mounted.byText("button", "Not spam"));
		release();
		await settle(mounted);
		await settle(mounted);

		assert.deepEqual(batches("/messages/not-spam"), [100, 30]);
	});

	it("keeps what is there when the rest fails, and takes nothing until it is all there", async () => {
		const opening = openConversation(DESKTOP, {
			length: 130,
			opened: mail(130),
		});
		laterPage = () => httpError(503);
		const mounted = await opening;
		await settle(mounted);
		assert.equal(senders(mounted).length, 100);
		assert.match(mounted.text(), /Couldn't load more mail/);

		await moveConversation(mounted, "projects");
		assert.equal(inFolder("projects"), 0);
		assert.match(mounted.text(), /Couldn't move this conversation/);
		assert.match(mounted.text(), /Not all mail of ".+" loaded/);
		const report = mounted.byText("a", "Report an issue") as HTMLAnchorElement;
		assert.doesNotMatch(
			new URL(report.href).searchParams.get("body") ?? "",
			/Not all mail of/,
		);

		laterPage = () => undefined;
		mounted.click(
			mounted.byText("button", "Couldn't load more mail. Try again"),
		);
		await shows(mounted, 130);
	});
});

describe("a conversation the server gives in one answer", () => {
	it("shows whole when it is exactly one page", async () => {
		const mounted = await openConversation(DESKTOP, {
			length: 100,
			opened: mail(100),
		});
		await settle(mounted);

		assert.deepEqual(senders(mounted), fromNewest(100, 1));
		assert.match(mounted.text(), /100 messages/);
	});

	it("asks once for a short conversation, and moves it whole", async () => {
		const mounted = await openConversation(DESKTOP, {
			length: 3,
			opened: mail(3),
		});
		await settle(mounted);
		assert.deepEqual(senders(mounted), fromNewest(3, 1));
		assert.match(mounted.text(), /3 messages/);
		assert.equal(http?.to(`/threads/${THREAD_ID}/messages`).length, 1);

		await moveConversation(mounted, "projects");
		assert.equal(inFolder("projects"), 3);
	});
});
