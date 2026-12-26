/**
 * One text gives one draft, also when the answer to its first save is lost or the
 * page is loaded again. A newer remit knows the key that goes along with each try,
 * and an older one ignores it and takes no draft without a To address.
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
const { forgetEmptyToRefusal } = await import("../../hooks/useSaveDraft");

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

const AUTOSAVE_MS = 2300;
const DRAFTS = "/mail/mbx-drafts";
const COMPOSE = `${DRAFTS}/compose`;
const FRIEND = "friend@example.com";
const KEY = "a-key-of-a-draft-1";
const KEPT = "remit:unsaved-draft:compose#1767225600000-0";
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
let knowsKeys: boolean;
/** The id of the draft that each key made. */
let keys: Map<string, string>;
let losesAnswers: boolean;
/** How long remit takes to answer a new draft. */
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
	if (knowsKeys && draftKey && sendImmediately) return httpError(400);
	const key = knowsKeys ? String(draftKey) : "";
	const before = keys.get(key);
	if (before)
		return (
			stored.get(before) ??
			new Response(
				JSON.stringify({ code: "draft_gone", message: "It is gone." }),
				{ status: 409, headers: { "content-type": "application/json" } },
			)
		);
	if (!knowsKeys && (input.toAddresses as string[]).length === 0)
		return httpError(
			400,
			"/requestBody/toAddresses: must NOT have fewer than 1 items",
		);
	made += 1;
	const draft: Mail = { ...mail(`new-${made}`, ""), ...input };
	stored.set(draft.outboxMessageId, draft);
	if (key) keys.set(key, draft.outboxMessageId);
	return draft;
};

const answer = async ({
	path,
	method,
	body = {},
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
	if (path.endsWith("/outbox"))
		return { items: isListed ? [...stored.values()] : [] };
	const [, id] = /\/outbox\/([^/]+)/.exec(path) ?? [];
	if (!id) return { items: [] };
	const found = stored.get(id);
	if (!found) return httpError(404, "Not found");
	if (method === "PATCH")
		Object.assign(found, JSON.parse(JSON.stringify(body)), { status: "draft" });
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
	forgetEmptyToRefusal();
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
	knowsKeys = true;
	losesAnswers = false;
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

for (const [server, knows] of [
	["knows the key", true],
	["ignores the key", false],
] as const)
	describe(`a remit that ${server}`, () => {
		beforeEach(() => {
			knowsKeys = knows;
		});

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
			await loadAgain("/mail/inbox");
			await dom.waitFor(() => isKept().length === 0, "the save", 5000);

			assert.deepEqual(subjects(), ["Lunch"]);
			assert.equal(patches().length, 0);
		});

		test("puts that draft on the account that was chosen since", async () => {
			accountIds = ["acc-1", "acc-2"];
			savedBefore(
				text("Lunch", { accountId: "acc-2" }),
				mail("first", "Lunch"),
			);
			await open("/mail/inbox");
			await dom.waitFor(() => isKept().length === 0, "the save", 5000);

			assert.deepEqual(
				[...stored.values()].map(({ accountId }) => accountId),
				["acc-2"],
			);
		});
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

	test("takes a file, unless remit still asks for the address", async () => {
		const asksFirst = /Add a To address before attaching a file/;
		await open(COMPOSE);
		await opens("");
		attachFile();
		await dom.waitFor(() => stored.size === 1, "the draft", 4000);
		await dom.wait(100);
		assert.doesNotMatch(shown(), asksFirst);

		knowsKeys = false;
		await go("/mail/inbox");
		await go(COMPOSE);
		await opens("");
		attachFile();
		await shows(asksFirst);
		assert.equal(stored.size, 1);
	});

	test("is not made of a new message that nobody wrote in", async () => {
		await open(COMPOSE);
		await opens("");
		await dom.wait(AUTOSAVE_MS);
		assert.equal(posts().length, 0);
	});

	test("waits for one when remit still asks for it, and is one draft then", async () => {
		knowsKeys = false;
		await open(COMPOSE);
		await opens("");
		typeSubject("Not addressed");
		await shows(/Not saved — add a To address to keep this draft\./);
		await go(DRAFTS);
		await shows(/Not addressed.*Not saved yet\. Add a To address\./);
		for (const _ of [1, 2]) {
			await act(() => dom.queryClient.invalidateQueries());
			await dom.wait(100);
		}
		assert.equal(posts().length, 1);
		assert.doesNotMatch(shown(), /Couldn't/);

		dom.click(dom.byText("button", "Not addressed"));
		await opens("Not addressed");
		addTo();
		await dom.waitFor(() => stored.size === 1, "the draft", 4000);
		await dom.wait(100);
		assert.deepEqual(subjects(), ["Not addressed"]);
		assert.deepEqual(isKept(), []);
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

	test("says so when Send finds it, and sends nothing", async () => {
		savedBefore(text("Lunch"), undefined);
		await open(COMPOSE);
		await opens("Lunch");
		dom.click(dom.byText("button", "Send"));
		await shows(GONE);
		assert.equal(http.to("/send").length, 0);
		assert.doesNotMatch(shown(), /Couldn't/);
	});

	test("makes one new draft of a text that nobody has open", async () => {
		savedBefore(text("Lunch"), undefined);
		await open("/mail/inbox");
		await dom.waitFor(() => stored.size === 1, "the new draft", 5000);
		await dom.wait(100);
		assert.deepEqual(subjects(), ["Lunch"]);
		assert.deepEqual(isKept(), []);
	});
});
