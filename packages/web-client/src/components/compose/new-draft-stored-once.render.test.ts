/**
 * One text gives one draft, also when the answer to its first save is lost or the
 * page is loaded again. Remit knows the key that goes along with each try.
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";
import { BroadcastChannel } from "node:worker_threads";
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
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";
import { assertReportsHoldNoMail } from "../../test-support/public-report";

const { textIdOf } = await import("../../lib/draft-text");
const { installSession } = await import("../../lib/session");
const { openedDrafts, updateOpenDraft } = await import("../../lib/open-draft");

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
	signInUrl: "/login",
	stop: () => {},
	sessionUrl: "/api/session",
});
globalThis.BroadcastChannel = originalChannel;

const AUTOSAVE_MS = 2300;
const DRAFTS = "/mail/mbx-drafts";
const COMPOSE = `${DRAFTS}/compose`;
const FRIEND = "friend@example.com";
const KEY = "a-key-of-a-draft-1";
const KEPT = "remit:unsaved-draft:compose#1767225600000-0";
const PAGE = 100;
const GONE = /What you typed goes to Drafts when you leave/;

const text = (subject: string, change: Partial<DraftData> = {}): DraftData => ({
	accountId: "acc-1",
	toAddresses: [FRIEND],
	ccAddresses: [],
	bccAddresses: [],
	subject,
	textBody: "Body",
	...change,
});
const mail = (outboxMessageId: string, subject: string, status = "draft") => ({
	...text(subject),
	outboxMessageId,
	fromAddress: "alice@example.com",
	references: [],
	attachments: [],
	status,
	createdAt: 0,
	updatedAt: 0,
});
type Mail = ReturnType<typeof mail>;

let dom: ReturnType<typeof createDomHarness>;
let http: HttpMock;
let history: ReturnType<typeof createBrowserHistory>;
let go: (to: string) => Promise<void>;
let stored: Map<string, Mail>;
/** The id of the draft that each key made. */
let keys: Map<string, string>;
let losesAnswers: boolean;
/** As reader does it: another account gives a draft another id. */
let movesDrafts: boolean;
/** How long remit takes to answer a new draft or a file. */
let answered: Promise<void>;
/** The list has more pages, and the draft isn't on the first one. */
let isListed: boolean;
let accountIds: string[];
let made = 0;

const create = ({
	draftKey,
	sendImmediately,
	...input
}: Record<string, unknown>) => {
	if (draftKey && sendImmediately) return httpError(400);
	const key = String(draftKey);
	const before = keys.get(key);
	if (before)
		return (
			stored.get(before) ??
			new Response(
				JSON.stringify({ code: "draft_gone", message: "It is gone." }),
				{ status: 409, headers: { "content-type": "application/json" } },
			)
		);
	made += 1;
	const draft: Mail = {
		...mail(`new-${made}`, ""),
		...input,
		createdAt: 1767225600000 + made,
	};
	stored.set(draft.outboxMessageId, draft);
	keys.set(key, draft.outboxMessageId);
	return draft;
};

const answer = async ({
	path,
	method,
	body = {},
	url,
}: HttpCall): Promise<unknown> => {
	if (path === "/api/session")
		return { partitionKey: "tenant", expiresAt: null };
	if (path === "/config")
		return makeConfig(
			accountIds.map((accountId) =>
				makeAccount({
					accountId,
					email: `${accountId}@example.com`,
					folderAppointments: [
						{ role: "Drafts", source: "Appointed", mailboxId: "mbx-drafts" },
					],
				}),
			),
		);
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
		const answer = create(body);
		const isLost = losesAnswers;
		await answered;
		if (isLost) throw new TypeError("Failed to fetch");
		return answer;
	}
	if (path.endsWith("/outbox")) {
		const asked = new URL(url, "http://localhost").searchParams.getAll(
			"status",
		);
		const items = [...stored.values()].filter(
			({ status }) => asked.length === 0 || asked.includes(status),
		);
		return { items: isListed ? items.slice(0, PAGE) : [] };
	}
	const [, id] = /\/outbox\/([^/]+)/.exec(path) ?? [];
	if (!id) return { items: [] };
	if (path.endsWith("/attachments")) await answered;
	const found = stored.get(id);
	if (!found) return httpError(404, "Not found");
	if (method === "DELETE") stored.delete(id);
	if (method === "PATCH") {
		const { accountId } = found;
		Object.assign(found, JSON.parse(JSON.stringify(body)), { status: "draft" });
		if (movesDrafts && found.accountId !== accountId) {
			stored.delete(id);
			found.outboxMessageId = `${id}-moved`;
			stored.set(found.outboxMessageId, found);
			if (losesAnswers) throw new TypeError("Failed to fetch");
		}
	}
	return found;
};

const open = async (at: string) => {
	http = mockFetch(answer);
	window.history.replaceState(null, "", at);
	history = createBrowserHistory();
	dom = createDomHarness({ viewportWidth: 1440 });
	const router = createAppRouter(dom.queryClient, noopTelemetry, history);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	go = (to) => act(() => router.navigate({ to }));
};
const closePage = () => {
	assertReportsHoldNoMail();
	dom.close();
	history.destroy();
	http.restore();
	for (const draft of openedDrafts(() => true)) {
		draft.cancelScheduled?.();
		draft.cancelScheduled = undefined;
		updateOpenDraft(draft, { isClosed: true });
	}
};
/** Only what the tab keeps comes along. */
const loadAgain = async (at: string) => {
	const kept = Object.entries({ ...sessionStorage });
	closePage();
	sessionStorage.clear();
	for (const [key, value] of kept) sessionStorage.setItem(key, value);
	await open(at);
};

beforeEach(() => {
	stored = new Map();
	keys = new Map();
	losesAnswers = false;
	movesDrafts = false;
	answered = Promise.resolve();
	isListed = true;
	accountIds = ["acc-1"];
	sessionStorage.clear();
});
afterEach(closePage);

const shown = () => document.body.textContent ?? "";
const shows = (what: RegExp) =>
	dom.waitFor(() => what.test(shown()), String(what), 5000);
const subject = () =>
	document.querySelector<HTMLInputElement>("input[data-subject-field]");
const opens = (value: string) =>
	dom.waitFor(() => subject()?.value === value, value, 5000);
const typeSubject = (value: string) =>
	dom.type(subject() as HTMLInputElement, value);
const addTo = () => {
	const to = document.querySelector<HTMLInputElement>("#address-field-To");
	assert.ok(to);
	dom.type(to, FRIEND);
	dom.dispatch(
		to,
		new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
	);
};
const attachFile = () => {
	const input = document.querySelector<HTMLInputElement>('input[type="file"]');
	assert.ok(input);
	Object.defineProperty(input, "files", {
		configurable: true,
		value: [new File(["a"], "a.txt")],
	});
	dom.dispatch(input, new Event("change", { bubbles: true }));
};
const write = async (value: string) => {
	await open(COMPOSE);
	await opens("");
	addTo();
	typeSubject(value);
};
/** A person finds the text in Drafts, where it says why it isn't saved. */
const openUnsaved = async (name: string) => {
	const unsaved = new RegExp(
		`${name}.*Not saved yet\\. Remit didn't answer\\. Open it to try again\\.`,
	);
	await shows(unsaved);
	const row = dom
		.queryAll("button")
		.find(({ textContent }) => unsaved.test(textContent ?? ""));
	assert.ok(row);
	dom.click(row);
};
const subjects = () => [...stored.values()].map((draft) => draft.subject);
const posts = () =>
	http.to("/outbox").filter(({ method }) => method === "POST");
const patches = () => http.calls.filter(({ method }) => method === "PATCH");
const usedKeys = () => new Set(posts().map(({ body }) => body?.draftKey));
const isKept = () =>
	Object.keys(sessionStorage).filter((key) => /unsaved-draft/.test(key));
/**
 * An earlier page saved "Lunch" without an answer, and kept what it has now.
 * Remit has made this of it since.
 */
const savedBefore = (edits: DraftData, now: Mail | undefined) => {
	sessionStorage.setItem(
		KEPT,
		JSON.stringify({
			partitionKey: "tenant",
			draftKey: KEY,
			known: [textIdOf(text("Lunch"))],
			edits,
		}),
	);
	keys.set(KEY, "first");
	if (now) stored.set("first", now);
};

test("has one draft of a text that was typed on after its first save got no answer", async () => {
	losesAnswers = true;
	await write("Lunch");
	await dom.waitFor(() => posts().length === 1, "the save", 4000);
	await dom.wait(50);
	losesAnswers = false;
	typeSubject("Lunch on Friday");
	await dom.waitFor(
		() => subjects().join() === "Lunch on Friday",
		"the draft",
		4000,
	);
	await dom.wait(100);
	assert.deepEqual(isKept(), []);
});

test("has one draft of it after the page is loaded again", async () => {
	losesAnswers = true;
	await write("Lunch");
	await dom.waitFor(() => posts().length === 1, "the save", 4000);
	await dom.wait(50);
	losesAnswers = false;
	await loadAgain(DRAFTS);
	await openUnsaved("Lunch");
	await opens("Lunch");
	await dom.waitFor(() => isKept().length === 0, "the save", 5000);

	assert.deepEqual(subjects(), ["Lunch"]);
	assert.equal(posts().length, 1);
	assert.equal(patches().length, 0);
});

test("puts that draft on the account that was chosen since", async () => {
	accountIds = ["acc-1", "acc-2"];
	savedBefore(text("Lunch", { accountId: "acc-2" }), mail("first", "Lunch"));
	await open("/mail/inbox");
	await dom.waitFor(() => isKept().length === 0, "the save", 5000);

	assert.deepEqual(
		[...stored.values()].map(({ accountId }) => accountId),
		["acc-2"],
	);
});

test("finds the draft by its key when the list doesn't show it", async () => {
	isListed = false;
	losesAnswers = true;
	await write("Lunch");
	await dom.waitFor(() => posts().length === 1, "the save", 4000);
	const first = usedKeys();
	await dom.wait(50);
	typeSubject("Lunch on Friday");
	await dom.waitFor(() => posts().length === 2, "the second try", 4000);
	await dom.wait(50);
	assert.deepEqual(usedKeys(), first);
	losesAnswers = false;
	await loadAgain(COMPOSE);
	await opens("Lunch on Friday");
	await dom.waitFor(
		() => subjects().join() === "Lunch on Friday",
		"the draft",
		4000,
	);
	assert.deepEqual(usedKeys(), first);
});

for (const hasFile of [false, true])
	test(`makes no second draft when From changes and the message is left${hasFile ? " with a file under way" : ""}`, async () => {
		accountIds = ["acc-1", "acc-2"];
		isListed = false;
		savedBefore(text("Lunch"), mail("first", "Lunch"));
		await open(COMPOSE);
		await opens("Lunch");
		losesAnswers = true;
		let release = () => {};
		answered = new Promise((resolve) => {
			release = resolve;
		});
		await dom.waitFor(() => posts().length === 1, "the save", 4000);
		if (hasFile) attachFile();
		const from = document.querySelector<HTMLElement>("#from-account-selector");
		assert.ok(from);
		dom.select(from, "acc-2@example.com");
		await go("/mail/inbox");
		losesAnswers = false;
		release();
		await dom.waitFor(
			() => stored.get("first")?.accountId === "acc-2",
			"the other account",
			6000,
		);
		await dom.wait(AUTOSAVE_MS);

		assert.deepEqual([...stored.keys()], ["first"]);
		assert.deepEqual([...usedKeys()], [KEY]);
		assert.deepEqual(isKept(), []);
	});

test("gives each new message a key of its own", async () => {
	await write("Lunch");
	await dom.waitFor(() => stored.size === 1, "the draft", 4000);
	await go(DRAFTS);
	await go(COMPOSE);
	await opens("");
	addTo();
	typeSubject("Lunch");
	await dom.waitFor(() => stored.size === 2, "the other draft", 4000);
	for (const key of keys.keys()) assert.match(key, /^.{16,64}$/);
});

describe("a draft without a To address", () => {
	test("is in Drafts like any other", async () => {
		await open(COMPOSE);
		await opens("");
		typeSubject("Not addressed");
		await shows(/Draft saved/);
		await go(DRAFTS);
		await shows(/Not addressed\(No recipients\)/);
		assert.doesNotMatch(shown(), /Not saved/);
		assert.deepEqual(isKept(), []);
	});

	test("takes a file", async () => {
		await open(COMPOSE);
		await opens("");
		attachFile();
		await dom.waitFor(() => stored.size === 1, "the draft", 4000);
		await dom.wait(100);
		assert.doesNotMatch(shown(), /could not be saved/);
	});

	test("is not made of a new message that nobody wrote in", async () => {
		await open(COMPOSE);
		await opens("");
		await dom.wait(AUTOSAVE_MS);
		assert.equal(posts().length, 0);
	});
});

describe("a repeated save that finds a mail", () => {
	for (const status of ["queued", "sending", "failed", "blocked", "unfiled"])
		test(`shows it in the Outbox when it is ${status} and has the text`, async () => {
			savedBefore(text("Lunch"), mail("first", "Lunch", status));
			await open(COMPOSE);
			await dom.waitFor(
				() => location.pathname === "/mail/outbox/draft/first",
				"the mail",
				6000,
			);
			await dom.wait(100);

			assert.deepEqual(
				[...stored.values()].map((mail) => [mail.subject, mail.status]),
				[["Lunch", status]],
			);
			assert.equal(patches().length, 0);
			assert.deepEqual(isKept(), []);
		});

	for (const status of ["queued", "failed"])
		test(`keeps what isn't in it as a new draft when it is ${status}`, async () => {
			savedBefore(text("Lunch on Friday"), mail("first", "Lunch", status));
			await open(COMPOSE);
			await opens("Lunch on Friday");
			await shows(GONE);
			assert.equal(stored.size, 1);
			await go(DRAFTS);
			await dom.waitFor(() => stored.size === 2, "the new draft", 4000);

			assert.deepEqual(
				[...stored.values()].map((mail) => [mail.subject, mail.status]),
				[
					["Lunch", status],
					["Lunch on Friday", "draft"],
				],
			);
			assert.equal(patches().length, 0);
		});

	test("does the same for a text that nobody has open", async () => {
		savedBefore(text("Lunch on Friday"), mail("first", "Lunch", "failed"));
		await open("/mail/inbox");
		await dom.waitFor(() => stored.size === 2, "the new draft", 5000);
		await dom.wait(100);

		assert.deepEqual(subjects(), ["Lunch", "Lunch on Friday"]);
		assert.equal(patches().length, 0);
		assert.deepEqual(isKept(), []);
	});

	test("makes nothing of a text that nobody has open when the mail has it", async () => {
		savedBefore(text("Lunch"), mail("first", "Lunch", "queued"));
		await open("/mail/inbox");
		await dom.waitFor(() => isKept().length === 0, "the text to go", 5000);
		await dom.wait(100);
		assert.deepEqual(subjects(), ["Lunch"]);
	});

	test("sends nothing when Send finds it", async () => {
		savedBefore(text("Lunch"), mail("first", "Lunch", "queued"));
		await open(COMPOSE);
		await opens("Lunch");
		dom.click(dom.byText("button", "Send"));
		await dom.waitFor(
			() => location.pathname === "/mail/outbox/draft/first",
			"the mail",
			4000,
		);
		assert.equal(http.to("/send").length, 0);
		assert.doesNotMatch(shown(), /Couldn't/);
	});

	test("saves nothing over a text from another device", async () => {
		savedBefore(text("Lunch, mine"), mail("first", "Lunch, theirs"));
		await open(COMPOSE);
		await opens("Lunch, mine");
		await shows(/changed somewhere else|another device/i);

		assert.deepEqual(subjects(), ["Lunch, theirs"]);
		assert.equal(patches().length, 0);
		assert.equal(isKept().length, 1);
	});
});

describe("a repeated save of a draft that is gone", () => {
	test("says so, and goes on as a new draft when somebody asks for that", async () => {
		savedBefore(text("Lunch"), undefined);
		await open(COMPOSE);
		await opens("Lunch");
		await shows(GONE);
		assert.equal(stored.size, 0);
		dom.click(dom.byText("button", "Keep as a new draft"));
		await dom.waitFor(() => stored.size === 1, "the new draft", 4000);
		await dom.wait(100);

		assert.deepEqual(subjects(), ["Lunch"]);
		assert.doesNotMatch(shown(), GONE);
		assert.equal(usedKeys().size, 2);
		assert.deepEqual(isKept(), []);
	});

	test("takes its row out of Drafts", async () => {
		savedBefore(text("Lunch on Friday"), mail("first", "Dinner"));
		await open(COMPOSE);
		await opens("Lunch on Friday");
		await shows(/Dinner/);
		stored.clear();
		await shows(GONE);
		await dom.waitFor(() => !/Dinner/.test(shown()), "the row to go");
	});

	test("says so when Send finds it, and sends nothing", async () => {
		savedBefore(text("Lunch"), undefined);
		await open(COMPOSE);
		await opens("Lunch");
		dom.click(dom.byText("button", "Send"));
		await shows(GONE);
		assert.equal(http.to("/send").length, 0);
		assert.doesNotMatch(shown(), /Couldn't/);
	});

	test("waits for a person when nobody has it open", async () => {
		savedBefore(text("Lunch"), undefined);
		await open(DRAFTS);
		await shows(/Lunch.*May have been sent\. Look in Sent first\./);
		await act(() => dom.queryClient.invalidateQueries());
		await dom.wait(100);
		assert.equal(stored.size, 0);
		assert.equal(posts().length, 1);

		dom.click(dom.byText("button", "Lunch"));
		await opens("Lunch");
		await shows(GONE);
		dom.click(dom.byText("button", "Keep as a new draft"));
		await dom.waitFor(() => stored.size === 1, "the new draft", 4000);
		await dom.wait(100);
		assert.deepEqual(subjects(), ["Lunch"]);
		assert.deepEqual(isKept(), []);
	});
});

describe("an older draft with the same text, when the first save never arrived", () => {
	for (const [who, at] of [
		["in the open message", COMPOSE],
		["that nobody has open", "/mail/inbox"],
	] as const)
		test(`keeps its text when a text ${who} is saved again`, async () => {
			savedBefore(text("Lunch on Friday"), undefined);
			keys.clear();
			stored.set("older", mail("older", "Lunch"));
			await open(at);
			await dom.waitFor(() => isKept().length === 0, "the save", 6000);
			await dom.wait(100);

			assert.deepEqual(subjects(), ["Lunch", "Lunch on Friday"]);
			assert.equal(patches().length, 0);
		});
});

test("makes a draft of a message that is left while its first save is lost, and leaves an older one with the same text alone", async () => {
	savedBefore(text("Lunch"), undefined);
	keys.clear();
	stored.set("older", mail("older", "Lunch on Friday"));
	let lose = () => {};
	answered = new Promise((_, reject) => {
		lose = () => reject(new TypeError("Failed to fetch"));
	});
	await open(COMPOSE);
	await opens("Lunch");
	await dom.waitFor(() => posts().length === 1, "the save", 4000);
	// It never arrived.
	stored.delete(keys.get(KEY) ?? "");
	keys.clear();
	typeSubject("Lunch on Friday");
	await dom.waitFor(
		() => openedDrafts(({ unanswered }) => unanswered === 2).length === 1,
		"the second save",
		4000,
	);
	await go("/mail/inbox");
	answered = Promise.resolve();
	lose();
	await dom.waitFor(() => isKept().length === 0, "the save", 5000);
	await dom.wait(100);

	assert.deepEqual(subjects(), ["Lunch on Friday", "Lunch on Friday"]);
	assert.deepEqual([...usedKeys()], [KEY]);
	assert.equal(patches().length, 0);
});

test("discards its own draft, and not an older one with the same text", async () => {
	let lose = () => {};
	answered = new Promise((_, reject) => {
		lose = () => reject(new TypeError("Failed to fetch"));
	});
	await write("Lunch");
	await dom.waitFor(() => posts().length === 1, "the save", 4000);
	const [lost] = stored.values();
	assert.ok(lost);
	// It never arrived.
	stored.clear();
	keys.clear();
	stored.set("older", {
		...lost,
		outboxMessageId: "older",
		subject: "Lunch on Friday",
	});
	typeSubject("Lunch on Friday");
	await dom.waitFor(
		() => openedDrafts(({ unanswered }) => unanswered === 2).length === 1,
		"the second save",
		4000,
	);
	dom.click(dom.byLabel("Discard"));
	await dom.waitFor(() => !subject(), "the composer to close", 4000);
	answered = Promise.resolve();
	lose();
	await dom.waitFor(
		() => http.calls.some(({ method }) => method === "DELETE"),
		"the delete",
		4000,
	);
	await dom.wait(100);
	assert.deepEqual([...stored.keys()], ["older"]);
});

test("starts a new message of its own after a jump between the composers of two lists", async () => {
	losesAnswers = true;
	await write("Lunch");
	await shows(/Couldn't save draft/);
	losesAnswers = false;
	stored.set("other", mail("other", "Another draft"));
	await go("/mail/inbox/compose/other");
	await opens("Another draft");
	await go(DRAFTS);
	await openUnsaved("Lunch");
	await opens("Lunch");
	await dom.waitFor(() => isKept().length === 0, "the first message", 5000);
	await go("/mail/inbox/compose/other");
	await opens("Another draft");
	await go("/mail/flagged/compose");
	await opens("");
	typeSubject("Dinner");
	await dom.waitFor(() => subjects().includes("Dinner"), "the draft", 4000);
	await dom.wait(100);
	assert.deepEqual(subjects(), ["Lunch", "Another draft", "Dinner"]);
	assert.equal(usedKeys().size, 2);
});

for (const [where, to, next] of [
	["another list's draft", "/mail/flagged/compose/other", "Another draft"],
	["another list's new message", "/mail/flagged/compose", ""],
	["itself in another list", "/mail/flagged/compose/first", "Lunch"],
] as const)
	test(`saves the choice in From that waits for a file after a jump to ${where}`, async () => {
		accountIds = ["acc-1", "acc-2"];
		stored.set("first", mail("first", "Lunch"));
		stored.set("other", mail("other", "Another draft"));
		let release = () => {};
		answered = new Promise((resolve) => {
			release = resolve;
		});
		await open("/mail/inbox/compose/first");
		await opens("Lunch");
		attachFile();
		await dom.waitFor(() => http.to("/attachments").length > 0, "the file");
		const from = document.querySelector<HTMLElement>("#from-account-selector");
		assert.ok(from);
		dom.select(from, "acc-2@example.com");
		await go(to);
		await opens(next);
		release();
		await dom.waitFor(
			() => stored.get("first")?.accountId === "acc-2",
			"the other account",
			6000,
		);
		assert.deepEqual(subjects(), ["Lunch", "Another draft"]);
		assert.equal(stored.get("other")?.accountId, "acc-1");
	});

test("sends its own draft after the message is left, and not an older one with the same text", async () => {
	savedBefore(text("Lunch"), undefined);
	keys.clear();
	stored.set("older", mail("older", "Lunch"));
	losesAnswers = true;
	let release = () => {};
	answered = new Promise((resolve) => {
		release = resolve;
	});
	await open(COMPOSE);
	await opens("Lunch");
	await dom.waitFor(() => posts().length === 1, "the save", 4000);
	dom.click(dom.byText("button", "Send"));
	await go("/mail/inbox");
	losesAnswers = false;
	release();
	await dom.waitFor(() => http.to("/send").length > 0, "the Send", 5000);

	const own = keys.get(String(posts()[0]?.body?.draftKey));
	assert.deepEqual(
		http.to("/send").map(({ path }) => path.split("/").at(-2)),
		[own],
	);
	assert.equal(usedKeys().size, 1);
});

test("keeps a forward apart from another mail's forward with the same words", async () => {
	savedBefore(text("Fwd: Invoice", { missingOriginalId: "mail-2" }), undefined);
	keys.clear();
	stored.set("older", {
		...mail("older", "Fwd: Invoice"),
		missingOriginalId: "mail-1",
	} as Mail);
	await open("/mail/inbox");
	await dom.waitFor(() => isKept().length === 0, "the save", 5000);
	await dom.wait(100);
	assert.equal(stored.size, 2);
});

test("takes the notice away when a repeated save finds the mail", async () => {
	losesAnswers = true;
	await write("Lunch");
	await shows(/Couldn't save draft/);
	losesAnswers = false;
	const [made] = stored.values();
	assert.ok(made);
	made.status = "queued";
	dom.click(dom.byText("button", "Send"));
	await dom.waitFor(
		() => location.pathname.startsWith("/mail/outbox/draft/"),
		"the mail",
		4000,
	);
	await dom.wait(100);
	assert.doesNotMatch(shown(), /Couldn't save draft/);
	assert.equal(http.to("/send").length, 0);
});

test("makes no second draft of a text without a key that Drafts has already", async () => {
	savedBefore(text("Lunch"), mail("first", "Lunch"));
	const kept = JSON.parse(sessionStorage.getItem(KEPT) ?? "");
	sessionStorage.setItem(
		KEPT,
		JSON.stringify({ ...kept, draftKey: undefined }),
	);
	await open("/mail/inbox");
	await dom.waitFor(() => isKept().length === 0, "the save", 5000);
	await dom.wait(100);
	assert.deepEqual(subjects(), ["Lunch"]);
	assert.equal(posts().length, 0);
});

describe("a From change without an answer", () => {
	const chooseFrom = (account: string) => {
		const from = document.querySelector<HTMLElement>("#from-account-selector");
		assert.ok(from);
		dom.select(from, `${account}@example.com`);
	};
	/** Remit made the change, and nobody here knows. */
	const changeWithoutAnswer = async () => {
		accountIds = ["acc-1", "acc-2", "acc-3"];
		movesDrafts = true;
		stored.set("older", mail("older", "Lunch"));
		await write("Lunch");
		chooseFrom("acc-1");
		await dom.waitFor(() => stored.size === 2, "the draft", 4000);
		await dom.wait(100);
		losesAnswers = true;
		chooseFrom("acc-2");
		await shows(/Couldn't save draft/);
		losesAnswers = false;
	};
	const drafts = () =>
		[...stored.values()].map(({ subject, accountId }) => [subject, accountId]);

	test("is followed by another one in the same draft", async () => {
		await changeWithoutAnswer();
		chooseFrom("acc-3");
		await shows(/Draft saved/);
		await go("/mail/inbox");
		await dom.wait(AUTOSAVE_MS);

		assert.deepEqual(drafts(), [
			["Lunch", "acc-1"],
			["Lunch", "acc-3"],
		]);
		assert.deepEqual(isKept(), []);
	});

	test("makes no second draft when the text opens in the next new message", async () => {
		await changeWithoutAnswer();
		await go("/mail/flagged/compose");
		await opens("");
		await act(() => dom.queryClient.invalidateQueries());
		await dom.waitFor(() => /compose#/.test(isKept().join()), "the text");
		await go("/mail/inbox");
		await go("/mail/inbox/compose");
		await opens("Lunch");
		await go("/mail/inbox");
		await dom.waitFor(() => isKept().length === 0, "the save", 6000);
		await dom.wait(100);

		assert.deepEqual(drafts(), [
			["Lunch", "acc-1"],
			["Lunch", "acc-2"],
		]);
	});

	test("leaves the draft alone once somebody else changed it", async () => {
		await changeWithoutAnswer();
		const moved = [...stored.values()].at(-1);
		assert.ok(moved);
		moved.subject = "Lunch, from the phone";
		typeSubject("Lunch on Friday");
		await shows(GONE);
		await go("/mail/inbox");
		await dom.waitFor(() => stored.size === 3, "its own draft", 5000);

		assert.deepEqual(subjects(), [
			"Lunch",
			"Lunch, from the phone",
			"Lunch on Friday",
		]);
	});
});

test("finds a draft of its text below a page of mail that was sent", async () => {
	for (let sent = 0; sent < PAGE; sent += 1)
		stored.set(`sent-${sent}`, mail(`sent-${sent}`, "Sent", "sent"));
	stored.set("older", mail("older", "Lunch"));
	savedBefore(text("Lunch"), undefined);
	keys.clear();
	await open("/mail/inbox");
	await dom.waitFor(() => isKept().length === 0, "the text to go", 5000);
	await dom.wait(100);
	assert.equal(posts().length, 0);
	assert.equal(stored.size, PAGE + 1);
});
