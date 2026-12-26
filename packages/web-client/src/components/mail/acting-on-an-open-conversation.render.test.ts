/**
 * Acting on an open conversation (#254, #349): a press on Trash counts as soon as
 * the button is there, and an error goes, with its "Try again", once the same mail
 * was dealt with another way. The server here holds one long conversation and one
 * short one.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { act, createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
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
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";
import {
	describedMessage,
	settle,
} from "../../test-support/intelligence-surface";

const PAGE = 100;
const DESKTOP: DomOptions = { viewportWidth: 1400 };
const PHONE: DomOptions = {
	viewportWidth: 390,
	pointer: "coarse",
	orientation: "portrait",
};
const NOTICE = 'section[aria-label="Notifications"]';
const LENGTHS = { long: 130, short: 3 };
type Thread = keyof typeof LENGTHS;

const account = makeAccount({
	accountId: "acc-1",
	lastSyncAt: Date.now(),
	folderAppointments: [
		{ role: "Inbox", mailboxId: "inbox", source: "Appointed" },
		{ role: "Trash", mailboxId: "trash", source: "Appointed" },
		{ role: "Archive", mailboxId: "archive", source: "Appointed" },
	],
});
const folders = ["inbox", "trash", "archive", "projects", "invoices"].map(
	(mailboxId) =>
		makeMailbox({
			mailboxId,
			fullPath: mailboxId === "inbox" ? "INBOX" : mailboxId,
		}),
);

let harness: DomHarness | undefined;
let http: HttpMock | undefined;
/** The folder each mail is in on the server. */
let folderOf: Map<string, string>;
let router: ReturnType<typeof createAppRouter>;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
});

const mailsOf = (thread: Thread) =>
	Array.from({ length: LENGTHS[thread] }, (_, index) => ({
		messageId: `${thread}-${index + 1}`,
		row: makeThreadMessage({
			messageId: `${thread}-${index + 1}`,
			threadMessageId: `row-${thread}-${index + 1}`,
			mailboxId: folderOf.get(`${thread}-${index + 1}`) ?? "projects",
			// A folder's own rows don't say whose they are.
			accountId: undefined,
			threadId: thread,
			subject: `The ${thread} one`,
			fromName: `Sender ${index + 1}`,
			sentDate: 1_767_225_600_000 + index * 60_000,
			isRead: true,
		}),
	}));

const newest = (thread: Thread) => `${thread}-${LENGTHS[thread]}`;

/** Answers a call instead of the server, or leaves it to the server. */
type Instead = (call: HttpCall) => unknown;

const serve = (instead: Instead): HttpMock =>
	mockFetch(async (call) => {
		const answer = await instead(call);
		if (answer !== undefined) return answer;
		const { path, body, url } = call;
		if (path === "/config") return makeConfig([account]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar(folders);
		if (path === "/messages/move" || path === "/messages/delete") {
			const { messageIds, destinationMailboxId, expectedMailboxId } = body as {
				messageIds: string[];
				destinationMailboxId?: string;
				expectedMailboxId?: string;
			};
			const taken = messageIds.filter(
				(id) => (expectedMailboxId ?? folderOf.get(id)) === folderOf.get(id),
			);
			const messages = taken.map((messageId) => ({
				messageId,
				mailboxId: folderOf.get(messageId),
			}));
			for (const id of taken) folderOf.set(id, destinationMailboxId ?? "trash");
			return {
				successCount: taken.length,
				failureCount: messageIds.length - taken.length,
				messages,
			};
		}
		const thread = path.match(/^\/threads\/(long|short)\/messages$/)?.[1];
		if (thread) {
			const all = mailsOf(thread as Thread)
				.map(({ row }) => row)
				.reverse();
			const from = Number(
				new URL(url).searchParams.get("continuationToken") ?? 0,
			);
			const to = from + PAGE;
			return {
				items: all.slice(from, to),
				continuationToken: to < all.length ? String(to) : undefined,
			};
		}
		if (path.startsWith("/messages/") && call.method === "GET")
			return describedMessage;
		// Every list shows both conversations by their newest mail.
		if (path.endsWith("/threads"))
			return {
				items: (["long", "short"] as const).flatMap((listed) =>
					mailsOf(listed)
						.slice(-1)
						.map(({ row }) => row),
				),
			};
		return { items: [], successCount: 1, failureCount: 0 };
	});

/** Opens the app on a conversation, and leaves it at its first render. */
const start = async (
	options: DomOptions,
	address: string,
	instead: Instead = () => undefined,
	folder = "projects",
) => {
	folderOf = new Map(
		(["long", "short"] as const).flatMap((thread) =>
			Array.from({ length: LENGTHS[thread] }, (_, index) => [
				`${thread}-${index + 1}`,
				folder,
			]),
		),
	);
	http = serve(instead);
	const mounted = createDomHarness(options);
	harness = mounted;
	router = createAppRouter(
		mounted.queryClient,
		noopTelemetry,
		createMemoryHistory({ initialEntries: [address] }),
	);
	await router.load();
	mounted.renderApp(createElement(RouterProvider, { router }));
	return mounted;
};

const addressOf = (thread: Thread) =>
	`/mail/projects/${thread}/${newest(thread)}`;

/** Opens a conversation, with all of its mail here unless `instead` says else. */
const open = async (thread: Thread, instead?: Instead) => {
	const mounted = await start(DESKTOP, addressOf(thread), instead);
	await mounted.waitFor(
		() => mounted.query('[data-testid="conversation-messages"]') !== null,
		"the conversation",
		10_000,
	);
	await settle(mounted);
	await settle(mounted);
	return mounted;
};

const goTo = async (mounted: DomHarness, thread: Thread) => {
	await act(async () => {
		await router.navigate({
			to: "/mail/$mailboxId/$threadId/$messageId",
			params: {
				mailboxId: "projects",
				threadId: thread,
				messageId: newest(thread),
			},
		});
	});
	await settle(mounted);
};

const inFolder = (folder: string) =>
	[...folderOf.values()].filter((mailboxId) => mailboxId === folder).length;

const trashButton = (mounted: DomHarness) =>
	mounted
		.queryAll<HTMLButtonElement>("button")
		.find(
			(button) =>
				button.getAttribute("aria-label") === "Move to Trash" ||
				button.textContent === "Trash",
		);

/** Presses Trash at the first render that has it. */
const trashAtOnce = async (mounted: DomHarness) => {
	if (!trashButton(mounted))
		await mounted.waitFor(
			() => trashButton(mounted) !== undefined,
			"Trash",
			10_000,
		);
	mounted.click(trashButton(mounted) as HTMLButtonElement);
};

/** Moves the conversation, or with another label the one mail that is open. */
const moveTo = async (
	mounted: DomHarness,
	folder: string,
	label = "Move to mailbox",
) => {
	mounted.click(mounted.byLabel(label));
	await settle(mounted);
	mounted.click(mounted.byText('[role="treeitem"], [role="option"]', folder));
	mounted.click(mounted.byText("button", `Move to ${folder}`));
	await settle(mounted);
	await settle(mounted);
};

const press = async (mounted: DomHarness, key: string) => {
	mounted.dispatch(
		mounted.window,
		new mounted.window.KeyboardEvent("keydown", { key, bubbles: true }),
	);
	await settle(mounted);
};

/** The notice on screen, of which there is one at a time. */
const notice = (mounted: DomHarness) =>
	mounted.query(NOTICE)?.textContent ?? "";

/** Refuses each call to a path until `works` is called. */
const refusing = (path: RegExp) => {
	let refuses = true;
	return {
		instead: (call: HttpCall) =>
			refuses && call.method !== "GET" && path.test(call.path)
				? httpError(503)
				: undefined,
		works: () => {
			refuses = false;
		},
	};
};

const holding = (path: RegExp) => {
	const held = Promise.withResolvers<void>();
	return {
		instead: ({ path: asked }: HttpCall) =>
			path.test(asked) ? held.promise : undefined,
		release: held.resolve,
	};
};

const CONVERSATION = /^\/threads\/\w+\/messages$/;
const LIST = /\/threads$/;
const SIDEBAR = /^\/sidebar$/;

describe("a press on Trash as soon as the button is there", () => {
	for (const [width, options] of [
		["a desktop", DESKTOP],
		["a phone", PHONE],
	] as const)
		for (const [late, path] of [
			["nothing", /^never$/],
			["the conversation", CONVERSATION],
			["the list", LIST],
			["the conversation and the list", /\/threads(\/\w+\/messages)?$/],
			["the folders", SIDEBAR],
		] as const) {
			// A phone shows its bar once it knows which mail that is about.
			if (options === PHONE && late === "the conversation and the list")
				continue;
			it(`counts once on ${width} when ${late} comes late`, async () => {
				const { instead, release } = holding(path);
				const mounted = await start(options, addressOf("short"), instead);

				await trashAtOnce(mounted);
				await settle(mounted);
				if (trashButton(mounted))
					mounted.click(trashButton(mounted) as HTMLButtonElement);
				await settle(mounted);
				release();

				// A phone's bar takes the open mail, a desktop's the conversation.
				const taken = options === PHONE ? 1 : 3;
				await mounted.waitFor(() => inFolder("trash") === taken, "Trash");
				await settle(mounted);
				assert.equal(http?.to("/messages/delete").length, 1);
				assert.equal(inFolder("trash"), taken);
				assert.equal(router.state.location.pathname, "/mail/projects");
				assert.equal(notice(mounted), "");
			});
		}

	it("counts in the unified inbox, and for an address without a mail", async () => {
		const mounted = await start(DESKTOP, "/mail/inbox/short");

		await trashAtOnce(mounted);

		await mounted.waitFor(() => inFolder("trash") === 3, "Trash");
		await settle(mounted);
		assert.equal(router.state.location.pathname, "/mail/inbox");
	});

	it("still asks before it erases mail that is in Trash", async () => {
		const mounted = await start(
			DESKTOP,
			"/mail/inbox/short",
			undefined,
			"trash",
		);

		await trashAtOnce(mounted);
		await settle(mounted);
		await settle(mounted);

		assert.equal(http?.to("/messages/delete").length, 0);
		assert.ok(mounted.query('[role="alertdialog"], [role="dialog"]'));
	});

	it("leaves a person where they went meanwhile", async () => {
		const { instead, release } = holding(SIDEBAR);
		const mounted = await start(PHONE, addressOf("short"), instead);

		await trashAtOnce(mounted);
		await act(() => router.navigate({ to: "/settings/appearance" }));
		await settle(mounted);
		release();

		await mounted.waitFor(() => inFolder("trash") === 1, "Trash");
		await settle(mounted);
		assert.equal(router.state.location.pathname, "/settings/appearance");
	});

	for (const [width, options, title, taken] of [
		["a desktop", DESKTOP, "Couldn't delete 3 messages", 3],
		["a phone", PHONE, "Couldn't delete this message", 1],
	] as const)
		it(`says so on ${width} when the folders don't come, and Try again deletes the mail`, async () => {
			let fails = true;
			const mounted = await start(options, addressOf("short"), ({ path }) =>
				fails && SIDEBAR.test(path) ? httpError(503) : undefined,
			);

			await trashAtOnce(mounted);
			await mounted.waitFor(() => notice(mounted).includes(title), "the error");
			assert.equal(inFolder("trash"), 0);

			fails = false;
			mounted.click(mounted.byText(`${NOTICE} button`, "Try again"));
			await mounted.waitFor(() => inFolder("trash") === taken, "Trash");
			await settle(mounted);
			assert.equal(notice(mounted), "");
		});
});

describe("an error about a conversation", () => {
	it("goes when the conversation was moved after a Trash that couldn't load it", async () => {
		let fails = true;
		const mounted = await open("long", ({ url }) =>
			fails && url.includes("continuationToken") ? httpError(503) : undefined,
		);
		mounted.click(mounted.byLabel("Move to Trash"));
		await settle(mounted);
		assert.match(notice(mounted), /Couldn't delete this conversation/);

		fails = false;
		await moveTo(mounted, "invoices");
		await mounted.waitFor(() => inFolder("invoices") === 130, "130", 5_000);
		await settle(mounted);

		assert.equal(notice(mounted), "");
		assert.equal(inFolder("trash"), 0);
	});

	it("goes when one of its mails was moved after a Trash that couldn't load it", async () => {
		const mounted = await open("long", ({ url }) =>
			url.includes("continuationToken") ? httpError(503) : undefined,
		);
		mounted.click(mounted.byLabel("Move to Trash"));
		await settle(mounted);
		assert.match(notice(mounted), /Couldn't delete this conversation/);

		await moveTo(mounted, "invoices", "Move this message");

		assert.equal(inFolder("invoices"), 1);
		assert.equal(notice(mounted), "");
	});

	it("goes when the conversation was moved after a Trash the server refused", async () => {
		const { instead, works } = refusing(/^\/messages\/delete$/);
		const mounted = await open("short", instead);
		mounted.click(mounted.byLabel("Move to Trash"));
		await settle(mounted);
		assert.match(notice(mounted), /3 messages may not have been deleted/);

		works();
		await goTo(mounted, "short");
		await moveTo(mounted, "invoices");

		assert.equal(inFolder("invoices"), 3);
		assert.equal(notice(mounted), "");
	});

	it("goes when the same button works the second time", async () => {
		const { instead, works } = refusing(/^\/messages\/delete$/);
		const mounted = await open("short", instead);
		mounted.click(mounted.byLabel("Move to Trash"));
		await settle(mounted);
		assert.notEqual(notice(mounted), "");

		works();
		await goTo(mounted, "short");
		mounted.click(mounted.byLabel("Move to Trash"));
		await settle(mounted);
		await settle(mounted);

		assert.equal(inFolder("trash"), 3);
		assert.equal(notice(mounted), "");
	});

	it("keeps to the mail that is left when one was moved on its own", async () => {
		const { instead, works } = refusing(/^\/messages\/delete$/);
		const mounted = await open("short", instead);
		mounted.click(mounted.byLabel("Move to Trash"));
		await settle(mounted);

		works();
		await goTo(mounted, "short");
		await moveTo(mounted, "invoices", "Move this message");
		assert.match(notice(mounted), /2 messages may not have been deleted/);

		mounted.click(mounted.byText(`${NOTICE} button`, "Try again"));
		await settle(mounted);
		await settle(mounted);
		assert.equal(inFolder("trash"), 2);
		assert.equal(folderOf.get(newest("short")), "invoices");
		assert.equal(notice(mounted), "");
	});

	it("stays when something else on the conversation worked", async () => {
		const { instead } = refusing(/^\/messages\/delete$/);
		const mounted = await open("short", instead);
		mounted.click(mounted.byLabel("Move to Trash"));
		await settle(mounted);

		await goTo(mounted, "short");
		await press(mounted, "u");
		mounted.click(mounted.byLabel("Star"));
		await settle(mounted);

		assert.equal(http?.to("/messages/flags").length, 1);
		assert.match(notice(mounted), /may not have been deleted/);
	});

	it("stays when another conversation was moved", async () => {
		const { instead } = refusing(/^\/messages\/delete$/);
		const mounted = await open("short", instead);
		mounted.click(mounted.byLabel("Move to Trash"));
		await settle(mounted);

		await goTo(mounted, "long");
		await settle(mounted);
		await moveTo(mounted, "invoices");
		await mounted.waitFor(() => inFolder("invoices") === 130, "130", 5_000);
		await settle(mounted);

		assert.match(notice(mounted), /may not have been deleted/);
	});

	it("goes when marking it as unread or starring it works the second time", async () => {
		const { instead, works } = refusing(/flags$/);
		const mounted = await open("short", instead);
		await press(mounted, "u");
		assert.match(notice(mounted), /Couldn't mark as unread/);
		mounted.click(mounted.byLabel("Star"));
		await settle(mounted);
		assert.match(notice(mounted), /Couldn't star message/);

		works();
		mounted.click(mounted.byLabel("Star"));
		await settle(mounted);
		assert.match(notice(mounted), /Couldn't mark as unread/);
		await press(mounted, "u");

		assert.equal(notice(mounted), "");
	});
});

describe("two conversations", () => {
	it("each have their own waiting action", async () => {
		const later = Promise.withResolvers<void>();
		const mounted = await open("long", ({ url }) =>
			url.includes("continuationToken") ? later.promise : undefined,
		);
		const isOff = () =>
			(mounted.byLabel("Move to Trash") as HTMLButtonElement).disabled;

		await moveTo(mounted, "invoices");
		assert.equal(isOff(), true);
		await goTo(mounted, "short");
		assert.equal(isOff(), false);
		await goTo(mounted, "long");
		assert.equal(isOff(), true);

		await goTo(mounted, "short");
		mounted.click(mounted.byLabel("Move to Trash"));
		await settle(mounted);
		assert.equal(inFolder("trash"), 3);
		assert.equal(inFolder("invoices"), 0);

		later.resolve();
		await mounted.waitFor(() => inFolder("invoices") === 130, "130", 5_000);
		await settle(mounted);
		assert.equal(inFolder("trash"), 3);
	});
});
