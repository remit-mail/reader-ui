/**
 * Text that only this tab has is where a person looks for it: in Drafts. It is
 * saved there as soon as it can be, and until then it has a row of its own.
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { BroadcastChannel } from "node:worker_threads";
import { onlineManager } from "@tanstack/react-query";
import { indexedDB } from "fake-indexeddb";
import { act, createElement } from "react";
import type { DraftData } from "../../hooks/useSaveDraft";
import { noopTelemetry } from "../../lib/telemetry";
import {
	createAppRouter,
	createBrowserHistory,
	createDomHarness,
	RouterProvider,
} from "../../test-support/browser-app";
import {
	makeAccount,
	makeConfig,
	makeMailbox,
	makeSidebar,
	makeUserSettings,
} from "../../test-support/fixtures";
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";
import { assertReportsHoldNoMail } from "../../test-support/public-report";

const { textIdOf } = await import("../../lib/draft-text");
const { dropWaitingText, waitingTexts } = await import(
	"../../hooks/useSaveDraft"
);
const { openedDrafts } = await import("../../lib/open-draft");
const { installSession } = await import("../../lib/session");

Object.assign(globalThis, { indexedDB });
const originalChannel = globalThis.BroadcastChannel;
globalThis.BroadcastChannel = class extends BroadcastChannel {
	constructor(name: string) {
		super(name);
		this.unref();
	}
} as unknown as typeof globalThis.BroadcastChannel;
installSession({
	getToken: async () => null,
	signOut: () => {},
	signInUrl: "/login",
	stop: () => {},
	sessionUrl: "/api/session",
});
globalThis.BroadcastChannel = originalChannel;

const AUTOSAVE_MS = 2200;
const DRAFTS = "/mail/mbx-drafts";

const text = (subject: string, to = ["friend@example.com"]): DraftData => ({
	accountId: "acc-1",
	toAddresses: to,
	ccAddresses: [],
	bccAddresses: [],
	subject,
	textBody: "Body",
});
const mail = (outboxMessageId: string, subject: string) => ({
	...text(subject),
	outboxMessageId,
	fromAddress: "alice@example.com",
	references: [],
	attachments: [],
	status: "draft",
	createdAt: 0,
	updatedAt: 0,
});

let dom: ReturnType<typeof createDomHarness>;
let http: HttpMock;
let history: ReturnType<typeof createBrowserHistory>;
let go: (to: string) => Promise<void>;
let stored: Map<string, ReturnType<typeof mail>>;
let run = 0;
let id: string;
let isAway: boolean;
/** What remit says instead of making a draft. */
let refusal: Response | undefined;
let canBeRead: boolean;
let canBeDeleted: boolean;
/** Before a new draft is made. */
let onCreate: () => Promise<void>;
/** Before the list goes out, which holds what was there when it was asked for. */
let onList: () => Promise<void>;

beforeEach(() => {
	run += 1;
	id = `draft-${run}`;
	stored = new Map([[id, mail(id, "Lunch")]]);
	isAway = false;
	refusal = undefined;
	canBeRead = true;
	canBeDeleted = true;
	onCreate = async () => undefined;
	onList = async () => undefined;
	sessionStorage.clear();
});
afterEach(() => {
	onlineManager.setOnline(true);
	assertReportsHoldNoMail();
	dom.close();
	history.destroy();
	http.restore();
});

const open = async (at: string, width = 1440) => {
	http = mockFetch(async ({ path, url, method, body }) => {
		if (path === "/api/session")
			return { partitionKey: "tenant", expiresAt: null };
		if (path === "/config")
			return makeConfig([
				makeAccount({
					accountId: "acc-1",
					folderAppointments: [
						{ role: "Drafts", source: "Appointed", mailboxId: "mbx-drafts" },
					],
				}),
			]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar")
			return makeSidebar([
				makeMailbox({
					mailboxId: "mbx-drafts",
					accountId: "acc-1",
					fullPath: "Drafts",
					specialUse: ["Drafts"],
				}),
			]);
		if (path.endsWith("/outbox") && method === "POST") {
			if (isAway) throw new TypeError("Failed to fetch");
			if (refusal) return refusal.clone();
			await onCreate();
			const created = {
				...mail(`new-${run}-${stored.size}`, ""),
				...body,
			} as ReturnType<typeof mail>;
			stored.set(created.outboxMessageId, created);
			return created;
		}
		const [, wanted] = /\/outbox\/([^/]+)/.exec(path) ?? [];
		if (path.endsWith("/outbox")) {
			const asked = new URL(url, "http://localhost").searchParams.getAll(
				"status",
			);
			const items = [...stored.values()].filter(
				({ status }) => asked.length === 0 || asked.includes(status),
			);
			await onList();
			return { items };
		}
		if (!wanted) return { items: [] };
		const found = stored.get(wanted);
		if (method === "GET" && !canBeRead) throw new TypeError("Failed to fetch");
		if (!found) return httpError(404, "Not found");
		if (method === "DELETE" && !canBeDeleted)
			return httpError(409, "This message is already sending.");
		if (method === "DELETE") stored.delete(wanted);
		if (method === "PATCH") Object.assign(found, body);
		if (path.endsWith("/send")) found.status = "queued";
		return found;
	});
	window.history.replaceState(null, "", at);
	history = createBrowserHistory();
	dom = createDomHarness({ viewportWidth: width });
	const router = createAppRouter(dom.queryClient, noopTelemetry, history);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	go = (to) => act(() => router.navigate({ to }));
};
const shown = () => document.body.textContent ?? "";
const shows = (what: RegExp) =>
	dom.waitFor(() => what.test(shown()), String(what), 5000);
const subject = () =>
	document.querySelector<HTMLInputElement>("input[data-subject-field]");
const row = (name: string) => dom.byText("button", name);
const subjects = () => [...stored.values()].map((draft) => draft.subject);
const posts = () =>
	http.to("/outbox").filter(({ method }) => method === "POST");
const readListAgain = async () => {
	await act(() => dom.queryClient.invalidateQueries());
	await dom.wait(100);
};
const isKept = () =>
	Object.keys(sessionStorage).filter((key) => /draft/.test(key));
/** What an earlier page in this tab left behind. */
const keep = (key: string, value: object) =>
	sessionStorage.setItem(
		`remit:${key}`,
		JSON.stringify({ partitionKey: "tenant", ...value }),
	);
const keepUnsaved = (known = [textIdOf(text("Lunch"))], mayBeSent = false) =>
	keep(`unsaved-draft:${id}`, {
		known,
		mayBeSent,
		edits: text("Lunch, unsaved"),
	});
const keepApart = () =>
	keep(`other-draft-texts:${id}`, {
		others: [
			{ edits: text("Put aside"), isTypedHere: true, draftSubject: "Lunch" },
		],
	});
/** Holds each answer until the test lets the oldest one go. */
const heldBack = () => {
	const waiting: (() => void)[] = [];
	return {
		hold: () => new Promise<void>((resolve) => waiting.push(resolve)),
		count: () => waiting.length,
		letGo: () => act(async () => waiting.shift()?.()),
	};
};
const rowsOf = (name: string) =>
	[...document.querySelectorAll("button")].filter((button) =>
		button.textContent?.includes(name),
	).length;
/** Every number of rows with this name that was on the screen from now on. */
const watchRows = (name: string) => {
	const seen = new Set([rowsOf(name)]);
	const observer = new MutationObserver(() => seen.add(rowsOf(name)));
	observer.observe(document.body, { childList: true, subtree: true });
	return () => {
		observer.disconnect();
		return [...seen];
	};
};
/** A new message is left on its way to Drafts, before any list was read. */
const leaveNewMessage = async (
	lists: ReturnType<typeof heldBack>,
	width: number,
) => {
	stored.clear();
	onList = lists.hold;
	const saves = heldBack();
	onCreate = saves.hold;
	await open(`${DRAFTS}/compose`, width);
	await dom.waitFor(() => subject() !== null, "the message", 5000);
	await dom.wait(50);
	dom.type(subject() as HTMLInputElement, "Picnic");
	await dom.wait(50);
	await go(DRAFTS);
	await shows(/Picnic.*Saving…/);
	await dom.waitFor(() => saves.count() === 1, "the save");
	await dom.waitFor(() => lists.count() > 0, "the first read");
	return saves;
};
/** Sends or discards the message that is open, and waits until remit has done it. */
const finishWith = async (button: "Send" | "Discard") => {
	if (button === "Send") {
		const to = document.querySelector<HTMLInputElement>(
			'input[placeholder="Recipients"]',
		);
		assert.ok(to);
		dom.type(to, "friend@example.com");
	}
	dom.click(
		[...document.querySelectorAll("button")].find((found) =>
			[found.textContent?.trim(), found.getAttribute("aria-label")].includes(
				button,
			),
		) as Element,
	);
	await dom.waitFor(() => subject() === null, "the message to close", 5000);
	await dom.waitFor(
		() => [...stored.values()].every(({ status }) => status !== "draft"),
		"it to go",
	);
};
const deleteRow = (name: string) => {
	const button = row(name).querySelector('[title="Delete draft"]');
	assert.ok(button);
	dom.click(button);
};

test("saves the texts of a draft that went while nobody had it open", async () => {
	keepUnsaved();
	keepApart();
	stored.clear();
	await open("/mail/inbox");
	await dom.waitFor(() => stored.size === 2, "the new drafts", 5000);
	await dom.wait(100);

	assert.deepEqual(subjects().sort(), ["Lunch, unsaved", "Put aside"]);
	assert.deepEqual(isKept(), []);
	assert.doesNotMatch(shown(), /somewhere else|Couldn't/);
});

test("leaves the texts of a draft that is still there with that draft", async () => {
	keepUnsaved();
	keepApart();
	await open(DRAFTS);
	await shows(/To: friend@example\.com/);
	await dom.wait(200);

	assert.deepEqual(subjects(), ["Lunch"]);
	assert.equal(isKept().length, 2);
	assert.doesNotMatch(shown(), /Not saved yet/);
});

for (const status of ["sending", "sent"]) {
	test(`saves the text of a draft that another device sent, now ${status}`, async () => {
		keepUnsaved();
		stored = new Map([[id, { ...mail(id, "Lunch"), status }]]);
		await open("/mail/inbox");
		await dom.waitFor(() => stored.size === 2, "the new draft", 5000);

		assert.deepEqual(subjects(), ["Lunch", "Lunch, unsaved"]);
		assert.deepEqual(isKept(), []);
	});

	test(`saves no text by itself that a Send from here may have taken, now ${status}`, async () => {
		keepUnsaved(undefined, true);
		stored = new Map([[id, { ...mail(id, "Lunch"), status }]]);
		await open(DRAFTS);
		await shows(/No drafts/);
		await dom.wait(200);
		assert.deepEqual(isKept(), [`remit:unsaved-draft:${id}`]);

		stored.clear();
		await act(() => dom.queryClient.invalidateQueries());
		await shows(/Lunch, unsaved.*May have been sent\. Look in Sent first\./);
		assert.deepEqual(subjects(), []);
	});
}

test("makes no draft of a text that another device sent just like that", async () => {
	keepUnsaved();
	keepApart();
	stored = new Map([
		[id, { ...mail(id, "Lunch, unsaved"), status: "sending" }],
	]);
	await open("/mail/inbox");
	await dom.waitFor(() => isKept().length === 0, "the texts to go", 5000);
	await dom.wait(100);

	assert.deepEqual(subjects(), ["Lunch, unsaved", "Put aside"]);
});

test("keeps the text of a sent mail that can't be read, until it can", async () => {
	keepUnsaved();
	stored = new Map([[id, { ...mail(id, "Lunch"), status: "sent" }]]);
	canBeRead = false;
	await open(DRAFTS);
	await shows(/No drafts/);
	await dom.wait(200);
	assert.deepEqual(subjects(), ["Lunch"]);
	assert.deepEqual(isKept(), [`remit:unsaved-draft:${id}`]);

	canBeRead = true;
	await readListAgain();
	await dom.waitFor(() => stored.size === 2, "the new draft", 5000);
	assert.deepEqual(isKept(), []);
});

test("makes no second draft of a text that is in Drafts already", async () => {
	keepUnsaved();
	stored = new Map([["moved", mail("moved", "Lunch, unsaved")]]);
	await open(DRAFTS);
	await dom.waitFor(() => isKept().length === 0, "the text to go", 5000);
	await dom.wait(100);

	assert.deepEqual(subjects(), ["Lunch, unsaved"]);
});

for (const width of [1440, 390])
	test(`shows a text without a To address after a reload at ${width} pixels, and opens it`, async () => {
		keep("unsaved-draft:compose#1767225600000-0", {
			edits: text("Not addressed", []),
		});
		keep("unsaved-draft:compose#1767225600001-0", {
			edits: text("The newest", []),
		});
		refusal = httpError(400, "Not now.");
		await open(DRAFTS, width);
		await shows(/Not addressed.*Not saved yet\. Not now\./);
		if (width === 1440) {
			// A new message that is open already makes room for it.
			await go(`${DRAFTS}/compose`);
			await dom.waitFor(() => subject()?.value === "The newest", "it", 5000);
		}

		dom.click(row("Not addressed"));
		await dom.waitFor(
			() => subject()?.value === "Not addressed",
			"the text",
			5000,
		);
		await go(DRAFTS);
		await shows(/The newest/);
		assert.match(shown(), /Not addressed/);
		for (const draft of openedDrafts(() => true)) {
			draft.cancelScheduled?.();
			draft.cancelScheduled = undefined;
		}
		for (const { key } of waitingTexts()) dropWaitingText(key);
	});

test("sends a text that remit refuses once, says why, and saves it once it is changed", async () => {
	keep("unsaved-draft:compose#1767225600000-0", { edits: text("Waits") });
	refusal = httpError(400, "This address is not valid.");
	await open(DRAFTS);
	await shows(
		/Waits.*Not saved yet\. This address is not valid\. Open it to change or discard it\./,
	);
	for (const _ of [1, 2, 3]) await readListAgain();
	await dom.wait(2500);
	assert.equal(posts().length, 1);

	refusal = undefined;
	dom.click(row("Waits"));
	await dom.waitFor(() => subject()?.value === "Waits", "the text", 4000);
	dom.type(subject() as HTMLInputElement, "Changed");
	await dom.waitFor(() => subjects().includes("Changed"), "the draft", 4000);
	assert.equal(posts().length, 2);
	assert.deepEqual(isKept(), []);
});

test("saves a text again by itself after a failure that can pass, but not at once", async () => {
	keep("unsaved-draft:compose#1767225600000-0", { edits: text("Waits") });
	refusal = httpError(503);
	await open(DRAFTS);
	await shows(/Waits.*Not saved yet\. To: friend@example\.com/);
	for (const _ of [1, 2, 3]) await readListAgain();
	assert.equal(posts().length, 1);

	refusal = undefined;
	await dom.waitFor(() => subjects().includes("Waits"), "the draft", 4000);
	assert.equal(posts().length, 2);
});

test("stops after ten failures, and then a person can try it again", async () => {
	const failure = { reason: "", isRefused: false, tries: 9, at: 0 };
	keep("unsaved-draft:compose#1767225600000-0", {
		edits: text("Waits"),
		failure,
	});
	refusal = httpError(503);
	await open(DRAFTS);
	await shows(
		/Not saved yet\. Something went wrong in Remit\. Open it to try again\./,
	);
	await readListAgain();
	assert.equal(posts().length, 1);

	refusal = undefined;
	dom.click(row("Waits"));
	await dom.waitFor(() => subjects().includes("Waits"), "the draft", 4000);
});

test("saves no other text in the place of one that was deleted during a save", async () => {
	keep("unsaved-draft:compose#1767225600000-0", { edits: text("Second") });
	keep("unsaved-draft:compose#1767225600001-0", { edits: text("First") });
	keep("unsaved-draft:compose#1767225600002-0", {
		mayBeSent: true,
		edits: text("Maybe sent"),
	});
	let answer = () => {};
	onCreate = () =>
		new Promise((resolve) => {
			answer = resolve;
		});
	await open(DRAFTS);
	await dom.waitFor(() => posts().length === 1, "the first save", 5000);
	await shows(/Second/);
	deleteRow("Second");
	answer();
	await dom.waitFor(() => subjects().includes("First"), "the draft", 4000);
	await dom.wait(200);

	assert.equal(posts().length, 1);
	assert.match(shown(), /May have been sent/);
});

test("keeps the row of a text while it is saved, and lets nobody open or delete it", async () => {
	keep("unsaved-draft:compose#1767225600000-0", { edits: text("Waits") });
	let answer = () => {};
	onCreate = () =>
		new Promise((resolve) => {
			answer = resolve;
		});
	await open(DRAFTS);
	await shows(/Waits.*Saving…/);
	dom.click(row("Waits"));
	deleteRow("Waits");
	await dom.wait(200);
	assert.equal(subject(), null);
	assert.match(shown(), /Waits.*Saving…/);

	// The row doesn't wait for the list to be read again.
	onList = () => new Promise(() => undefined);
	const rowsSeen = watchRows("Waits");
	answer();
	await shows(/Waits.*To: friend@example\.com/);
	assert.deepEqual(rowsSeen(), [1]);
	assert.deepEqual(subjects(), ["Lunch", "Waits"]);
	assert.equal(posts().length, 1);
});

test("tries a text again once the new message that was open is closed", async () => {
	keep("unsaved-draft:compose#1767225600000-0", { edits: text("Waits") });
	keep("unsaved-draft:compose#1767225600001-0", { edits: text("Open") });
	const tries = () => posts().filter(({ body }) => body?.subject === "Waits");
	refusal = httpError(503);
	await open("/mail/inbox");
	await dom.waitFor(() => tries().length === 1, "the first try", 5000);
	refusal = httpError(400, "Not now.");
	await go("/mail/inbox/compose");
	await dom.waitFor(() => subject()?.value === "Open", "the other", 5000);
	await dom.wait(2500);
	assert.equal(tries().length, 1);

	refusal = undefined;
	await go("/mail/inbox");
	await dom.waitFor(() => subjects().includes("Waits"), "the draft", 4000);
});

test("deletes a draft that can't be read when this tab has no text of it", async () => {
	canBeRead = false;
	await open(DRAFTS);
	await shows(/To: friend@example\.com/);
	deleteRow("Lunch");
	await shows(/No drafts/);
	assert.deepEqual(subjects(), []);
});

test("deletes nothing without a connection, because it can't tell what the draft holds", async () => {
	keepUnsaved([textIdOf(text("Before a change from somewhere else"))]);
	await open(DRAFTS);
	await shows(/To: friend@example\.com/);
	canBeRead = false;
	act(() => onlineManager.setOnline(false));
	deleteRow("Lunch");
	await shows(/Couldn't delete messageRemit didn't answer\. Try again\./);
	assert.deepEqual(subjects(), ["Lunch"]);
	assert.equal(isKept().length, 1);

	canBeRead = true;
	act(() => onlineManager.setOnline(true));
	await dom.wait(100);
	assert.deepEqual(subjects(), ["Lunch"]);
	deleteRow("Lunch");
	await dom.waitFor(
		() => subjects().join() === "Lunch, unsaved",
		"the text as its own draft",
		4000,
	);
});

test("says it when remit refuses to delete a draft", async () => {
	keepUnsaved();
	canBeDeleted = false;
	await open(DRAFTS);
	await shows(/To: friend@example\.com/);
	deleteRow("Lunch");
	await shows(/Couldn't delete messageThis message is already sending\./);
	assert.equal(isKept().length, 1);
});

test("deletes what opening the draft would have shown with it", async () => {
	keepUnsaved();
	await open(DRAFTS);
	await shows(/To: friend@example\.com/);
	deleteRow("Lunch");
	await dom.waitFor(() => stored.size === 0, "the draft to go");
	await shows(/No drafts/);
	await dom.wait(200);

	assert.deepEqual(subjects(), []);
	assert.deepEqual(isKept(), []);
});

for (const [what, keepIt, name] of [
	["was put aside", keepApart, "Put aside"],
	[
		"a change from somewhere else took the place of",
		() => keepUnsaved([textIdOf(text("Before that change"))]),
		"Lunch, unsaved",
	],
] as const)
	test(`gives a text that ${what} a row of its own when its draft is deleted`, async () => {
		keepIt();
		await open(DRAFTS);
		await shows(/To: friend@example\.com/);
		deleteRow("Lunch");
		await dom.waitFor(() => subjects().join() === name, "its draft", 4000);
		await shows(new RegExp(name));
		assert.deepEqual(isKept(), []);
	});

test("closes the draft that is open when its row is deleted, and saves nothing", async () => {
	await open(`${DRAFTS}/compose/${id}`);
	await dom.waitFor(() => subject()?.value === "Lunch", "it", 5000);
	await dom.wait(50);
	dom.type(subject() as HTMLInputElement, "Lunch, typed last");
	deleteRow("Lunch");
	await dom.waitFor(() => subject() === null, "the message to close", 4000);
	await dom.wait(AUTOSAVE_MS);

	assert.deepEqual(subjects(), []);
	assert.doesNotMatch(shown(), /somewhere else|Couldn't/);
});

test("says where a text is that can't be saved when its draft is gone", async () => {
	await open(`/mail/inbox/compose/${id}`);
	await dom.waitFor(() => subject()?.value === "Lunch", "it", 5000);
	await dom.wait(50);
	stored.clear();
	dom.type(subject() as HTMLInputElement, "Lunch on Friday");
	await shows(/What you typed goes to Drafts when you leave/);
	isAway = true;
	await go(DRAFTS);
	await shows(
		/Your text isn't saved yetOpen "Lunch on Friday" from Drafts in this tab\./,
	);
	assert.match(shown(), /Not saved yet\. To: friend@example\.com/);

	isAway = false;
	dom.click(row("Lunch on Friday"));
	await dom.waitFor(() => subject()?.value === "Lunch on Friday", "it", 4000);
	assert.doesNotMatch(shown(), /isn't saved yet/);
	await dom.wait(AUTOSAVE_MS);
	assert.deepEqual(subjects(), ["Lunch on Friday"]);
});

for (const width of [1440, 390])
	test(`keeps the row of a new draft when the list was asked for before its save at ${width} pixels`, async () => {
		const lists = heldBack();
		const saves = await leaveNewMessage(lists, width);
		const before = lists.count();
		const rowsSeen = watchRows("Picnic");

		await saves.letGo();
		await shows(/Picnic.*\(No recipients\)/);
		await dom.waitFor(() => lists.count() > before, "a new read");
		for (let asked = 0; asked < before; asked += 1) await lists.letGo();
		await dom.wait(100);
		assert.match(shown(), /Picnic.*\(No recipients\)/);

		onList = async () => undefined;
		while (lists.count() > 0) await lists.letGo();
		await dom.wait(100);
		assert.deepEqual(rowsSeen(), [1]);
		assert.deepEqual(subjects(), ["Picnic"]);
	});

test("shows a new draft and says that the others couldn't be read", async () => {
	const lists = heldBack();
	const saves = await leaveNewMessage(lists, 390);
	onList = async () => {
		throw new TypeError("Failed to fetch");
	};
	await saves.letGo();
	await shows(/Picnic.*\(No recipients\).*Couldn't load messages/);

	onList = async () => undefined;
	stored.set("older", mail("older", "Older"));
	dom.click(row("Retry"));
	await shows(/Older/);
	assert.equal(rowsOf("Picnic"), 1);
	assert.doesNotMatch(shown(), /load messages/);
});

for (const [what, button] of [
	["sent", "Send"],
	["discarded", "Discard"],
] as const)
	test(`shows no draft that was ${what} before the list was read`, async () => {
		const lists = heldBack();
		onList = lists.hold;
		stored.clear();
		await open("/mail/inbox/compose", 390);
		await dom.waitFor(() => subject() !== null, "the message", 5000);
		await dom.wait(50);
		dom.type(subject() as HTMLInputElement, "Picnic");
		await dom.waitFor(() => stored.size === 1, "the draft", 4000);
		await dom.wait(50);
		await finishWith(button);
		await dom.wait(50);
		await go(DRAFTS);
		await dom.wait(100);
		assert.equal(rowsOf("Picnic"), 0);

		onList = async () => undefined;
		while (lists.count() > 0) await lists.letGo();
		await shows(/No drafts/);
	});

for (const [what, button] of [
	["sent", "Send"],
	["discarded", "Discard"],
] as const)
	test(`still says that the list couldn't be read after its new draft is ${what}`, async () => {
		const lists = heldBack();
		const saves = await leaveNewMessage(lists, 1440);
		onList = async () => {
			throw new TypeError("Failed to fetch");
		};
		await saves.letGo();
		await shows(/Picnic.*\(No recipients\).*Couldn't load messages/);
		dom.click(row("Picnic"));
		await dom.waitFor(() => subject() !== null, "the draft", 5000);
		await dom.wait(50);

		await finishWith(button);
		await dom.wait(100);
		assert.equal(rowsOf("Picnic"), 0);
		assert.match(shown(), /Couldn't load messages/);
		assert.doesNotMatch(shown(), /No drafts/);
	});
