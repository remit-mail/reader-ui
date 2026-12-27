/**
 * A new message has another composer on each side of 1024 pixels, so turning a
 * tablet closes one and opens the other. The message goes on in the one that opens.
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { BroadcastChannel } from "node:worker_threads";
import { indexedDB } from "fake-indexeddb";
import { act, createElement } from "react";
import {
	DEFAULT_VIEWPORT,
	setViewport,
} from "../../../test-support/dom-env.mjs";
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
	signOut: () => {},
	signInUrl: "/login",
	stop: () => {},
	sessionUrl: "/api/session",
});
globalThis.BroadcastChannel = originalChannel;

// jsdom has neither.
globalThis.ClipboardEvent ??= class extends Event {
	constructor(type: string) {
		super(type, { bubbles: true, cancelable: true });
	}
} as unknown as typeof ClipboardEvent;
Range.prototype.getBoundingClientRect ??= () => new DOMRect();

const AUTOSAVE_MS = 2300;
const WIDE = 1024;
const NARROW = 1023;

interface StoredFile {
	outboxAttachmentId: string;
	filename: string;
	state: "Pending" | "Stored";
	[field: string]: unknown;
}
interface Stored {
	outboxMessageId: string;
	subject: string;
	textBody: string;
	toAddresses: string[];
	attachments: StoredFile[];
	[field: string]: unknown;
}

let dom: ReturnType<typeof createDomHarness>;
let http: HttpMock;
let history: ReturnType<typeof createBrowserHistory>;
let stored: Map<string, Stored>;
/** Before remit answers to a new draft, and to the bytes of a file. */
let onCreate: () => Promise<void>;
let onUpload: () => Promise<void>;
/** Drops the connection of an upload that `held` holds. */
let dropUploads: () => void;
let held: () => Promise<void>;
let accountIds: string[];

beforeEach(() => {
	stored = new Map();
	onCreate = async () => undefined;
	onUpload = async () => undefined;
	const dropped = new Promise<void>((resolve) => {
		dropUploads = resolve;
	});
	held = async () => {
		await dropped;
		throw new Error("the connection dropped");
	};
	accountIds = ["acc-1"];
	sessionStorage.clear();
});
afterEach(async () => {
	// Left, so the next test doesn't go on with this message.
	await act(() => history.push("/mail/inbox"));
	// The renewal timer of an open upload keeps the process alive for 14 minutes.
	dropUploads();
	await dom.flush();
	dom.close();
	history.destroy();
	http.restore();
});

const open = async (width: number, at = "/mail/inbox/compose") => {
	http = mockFetch(async ({ path, method, body, url }) => {
		if (url.startsWith("https://upload.test")) {
			await onUpload();
			return {};
		}
		if (path === "/api/session")
			return { partitionKey: "tenant", expiresAt: null };
		if (path === "/config")
			return makeConfig(
				accountIds.map((accountId) =>
					makeAccount({ accountId, email: `${accountId}@example.com` }),
				),
			);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar")
			return makeSidebar([
				makeMailbox({
					mailboxId: "mbx-inbox",
					accountId: "acc-1",
					fullPath: "INBOX",
				}),
			]);
		if (path.endsWith("/outbox") && method === "POST") {
			await onCreate();
			const created = {
				ccAddresses: [],
				bccAddresses: [],
				references: [],
				fromAddress: "alice@example.com",
				status: "draft",
				createdAt: 0,
				updatedAt: 0,
				...body,
				attachments: [],
				outboxMessageId: `draft-${stored.size + 1}`,
			} as unknown as Stored;
			stored.set(created.outboxMessageId, created);
			return created;
		}
		if (path.endsWith("/outbox")) return { items: [...stored.values()] };
		const [, id, fileId] =
			/\/outbox\/([^/]+)(?:\/attachments\/([^/]+))?/.exec(path) ?? [];
		if (!id) return { items: [] };
		const draft = stored.get(id);
		if (!draft) return httpError(404, "Not found");
		if (path.endsWith("/attachments")) {
			const outboxAttachmentId = `file-${draft.attachments.length + 1}`;
			const file: StoredFile = {
				...body,
				filename: String(body?.filename),
				outboxAttachmentId,
				contentId: `${outboxAttachmentId}@remit`,
				contentUrl: `/files/${outboxAttachmentId}`,
				state: "Pending",
			};
			draft.attachments.push(file);
			return {
				...file,
				uploadUrl: `https://upload.test/${outboxAttachmentId}`,
				uploadExpiresAt: Math.floor(Date.now() / 1000) + 900,
			};
		}
		const file = draft.attachments.find(
			({ outboxAttachmentId }) => outboxAttachmentId === fileId,
		);
		if (file) return Object.assign(file, { state: "Stored" });
		if (method === "PATCH") {
			const { attachmentIds, ...fields } = body as {
				attachmentIds?: string[];
			};
			Object.assign(draft, fields);
			if (attachmentIds)
				draft.attachments = draft.attachments.filter(({ outboxAttachmentId }) =>
					attachmentIds.includes(outboxAttachmentId),
				);
		}
		return structuredClone(draft);
	});
	window.history.replaceState(null, "", at);
	history = createBrowserHistory();
	dom = createDomHarness({ viewportWidth: width });
	const router = createAppRouter(dom.queryClient, noopTelemetry, history);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	await dom.waitFor(
		() => dom.query("[contenteditable], textarea") !== null,
		"the composer",
		30_000,
	);
};
const field = (selector: string) => {
	const found = dom.query<HTMLInputElement>(selector);
	assert.ok(found, `no ${selector}`);
	return found;
};
const SUBJECT = "input[data-subject-field]";
const TO = "#address-field-To";
const write = async () => {
	dom.type(field(SUBJECT), "Lunch");
	dom.click(field('button[title="Plain text"]'));
	await dom.waitFor(() => dom.query("textarea") !== null, "plain text");
	dom.type(field("textarea"), "On Friday?");
	await dom.flush();
};
const address = async () => {
	dom.type(field(TO), "friend@example.com");
	dom.dispatch(
		field(TO),
		new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
	);
	await dom.flush();
};
const attach = async () => {
	const input = field('input[type="file"]');
	Object.defineProperty(input, "files", {
		configurable: true,
		value: [new File(["menu"], "menu.txt", { type: "text/plain" })],
	});
	dom.dispatch(input, new window.Event("change", { bubbles: true }));
	await dom.flush();
};
/** A picture from the clipboard, in the text. */
const paste = async () => {
	const clipboardData = {
		types: ["Files"],
		files: [new File(["png"], "lake.png", { type: "image/png" })],
		getData: () => "",
	};
	dom.dispatch(
		field("[contenteditable]"),
		Object.assign(new ClipboardEvent("paste"), { clipboardData }),
	);
	await dom.flush();
};
const files = () =>
	dom
		.queryAll("[data-testid=compose-attachment]")
		.map((row) => [
			row.querySelector("bdi")?.textContent,
			row.getAttribute("data-state"),
		]);
/** Another composer opens. The one before had this very field. */
const cross = async (width: number) => {
	const before = field(SUBJECT);
	act(() => setViewport({ ...DEFAULT_VIEWPORT, width }));
	await dom.waitFor(
		() => dom.query(SUBJECT) !== null && dom.query(SUBJECT) !== before,
		"the other composer",
		10_000,
	);
};
/** Only what the tab keeps by the time the page goes comes along. */
const reload = async (width: number) => {
	dom.dispatch(window, new Event("pagehide"));
	const kept = Object.entries({ ...sessionStorage });
	dom.close();
	history.destroy();
	http.restore();
	for (const draft of openedDrafts(() => true)) {
		draft.cancelScheduled?.();
		updateOpenDraft(draft, { isClosed: true });
	}
	sessionStorage.clear();
	for (const [key, value] of kept) sessionStorage.setItem(key, value);
	await open(width, window.location.pathname);
};
const holdsTheMail = async () => {
	await dom.waitFor(
		() =>
			dom.query<HTMLInputElement>(SUBJECT)?.value === "Lunch" &&
			dom.query<HTMLTextAreaElement>("textarea")?.value === "On Friday?",
		"the subject and the text",
		5000,
	);
};
const LOST_PICTURE =
	'"lake.png" did not finish uploading. Remove it and attach it again.';
/** The row of the picture says so, only Remove is offered and Send is refused. */
const asksForThePictureAgain = () => {
	assert.deepEqual(files(), [["lake.png", "failed"]]);
	assert.equal(
		dom.query("[data-testid=compose-attachment-error]")?.textContent,
		LOST_PICTURE,
	);
	assert.ok(!dom.queryAll("button").some((b) => b.textContent === "Try again"));
	assert.match(
		field("[data-testid=compose-send]").title,
		/"lake\.png" is not attached/,
	);
};
const drafts = () =>
	[...stored.values()].map(({ subject, textBody, toAddresses }) => ({
		subject,
		textBody,
		toAddresses,
	}));
const LUNCH = {
	subject: "Lunch",
	textBody: "On Friday?",
	toAddresses: ["friend@example.com"],
};

for (const [from, to] of [
	[WIDE, NARROW],
	[NARROW, WIDE],
]) {
	const turn = `from ${from} to ${to} pixels`;

	test(`keeps a mail without a recipient ${turn}, and there and back`, async () => {
		await open(from);
		await write();
		await cross(to);
		await holdsTheMail();
		await cross(from);
		await holdsTheMail();

		await address();
		await dom.wait(AUTOSAVE_MS);
		assert.deepEqual(drafts(), [LUNCH]);
	});

	for (const at of ["/mail/inbox/compose", "/mail/inbox/compose/"])
		test(`keeps a mail at ${at} that isn't saved yet ${turn}, as one draft`, async () => {
			await open(from, at);
			await write();
			await address();
			await cross(to);
			await holdsTheMail();
			await dom.wait(AUTOSAVE_MS);
			await holdsTheMail();
			assert.deepEqual(drafts(), [LUNCH]);
		});

	test(`keeps a mail that is being saved ${turn}, as one draft`, async () => {
		let answer = () => {};
		onCreate = () =>
			new Promise((resolve) => {
				answer = resolve;
			});
		await open(from);
		await write();
		await address();
		await dom.wait(AUTOSAVE_MS);
		await cross(to);
		await holdsTheMail();
		answer();
		await dom.wait(AUTOSAVE_MS);
		await holdsTheMail();
		assert.deepEqual(drafts(), [LUNCH]);
	});

	test(`keeps a saved mail and its file ${turn}`, async () => {
		await open(from);
		await write();
		await address();
		await attach();
		await dom.waitFor(() => files()[0]?.[1] === "attached", "the file", 5000);
		await cross(to);
		await holdsTheMail();
		await dom.waitFor(() => files().length === 1, "the file", 5000);
		assert.deepEqual(files(), [["menu.txt", "attached"]]);
		await dom.wait(AUTOSAVE_MS);
		assert.deepEqual(drafts(), [LUNCH]);
	});

	test(`keeps a file that is still uploading ${turn}`, async () => {
		let answer = () => {};
		onUpload = () =>
			new Promise((resolve) => {
				answer = resolve;
			});
		await open(from);
		await write();
		await address();
		await attach();
		await dom.wait(100);
		assert.deepEqual(files(), [["menu.txt", "uploading"]]);
		await cross(to);
		await holdsTheMail();
		await dom.wait(100);
		assert.deepEqual(files(), [["menu.txt", "uploading"]]);
		answer();
		await dom.wait(100);
		assert.deepEqual(files(), [["menu.txt", "attached"]]);
		assert.deepEqual(drafts(), [LUNCH]);
	});

	test(`keeps the choice in From that waits for a file ${turn}`, async () => {
		accountIds = ["acc-1", "acc-2"];
		let answer = () => {};
		onUpload = () =>
			new Promise((resolve) => {
				answer = resolve;
			});
		await open(from);
		await write();
		await address();
		dom.select(field("#from-account-selector"), "acc-1@example.com");
		await attach();
		await dom.waitFor(() => files()[0]?.[1] === "uploading", "the upload");
		dom.select(field("#from-account-selector"), "acc-2@example.com");
		await cross(to);
		await holdsTheMail();
		assert.equal(
			dom.selected(field("#from-account-selector")),
			"acc-2@example.com",
		);
		answer();
		await dom.waitFor(
			() => stored.get("draft-1")?.accountId === "acc-2",
			"the other account",
			5000,
		);
		assert.deepEqual(drafts(), [LUNCH]);
	});

	test(`keeps the mail on the screen ${turn}, and not a text that waits`, async () => {
		await open(from);
		await write();
		sessionStorage.setItem(
			`remit:unsaved-draft:compose#${Date.now() + 1000}-0`,
			JSON.stringify({
				partitionKey: "tenant",
				edits: { ...LUNCH, accountId: "acc-1", subject: "Another mail" },
			}),
		);
		await cross(to);
		await holdsTheMail();
	});

	test(`leaves a mail with only a file empty ${turn}, and not with a text that waits`, async () => {
		let answer = () => {};
		const answered = new Promise<void>((resolve) => {
			answer = resolve;
		});
		onCreate = () => answered;
		await open(from);
		await attach();
		sessionStorage.setItem(
			`remit:unsaved-draft:compose#${Date.now() + 1000}-0`,
			JSON.stringify({
				partitionKey: "tenant",
				edits: { ...LUNCH, accountId: "acc-1" },
			}),
		);
		await cross(to);
		await dom.wait(100);
		assert.equal(field(SUBJECT).value, "");
		assert.equal(field("[contenteditable]").textContent, "");
		answer();
		await dom.waitFor(() => files()[0]?.[1] === "attached", "the file", 5000);
	});

	test(`asks again for a pasted picture that is still uploading ${turn}`, async () => {
		let answer = () => {};
		onUpload = () =>
			new Promise((resolve) => {
				answer = resolve;
			});
		await open(from);
		dom.type(field(SUBJECT), "Lunch");
		await address();
		await paste();
		await dom.wait(100);
		assert.deepEqual(files(), [["lake.png", "uploading"]]);
		await cross(to);
		await dom.wait(100);
		asksForThePictureAgain();
		answer();
		await dom.wait(100);
		asksForThePictureAgain();

		dom.click(dom.byLabel("Remove lake.png"));
		await dom.wait(AUTOSAVE_MS);
		assert.deepEqual(files(), []);
		assert.deepEqual([...stored.values()][0]?.attachments, []);
	});
}

test("keeps the choice in From that waits for a file after a reload", async () => {
	accountIds = ["acc-1", "acc-2"];
	onUpload = held;
	await open(WIDE);
	await write();
	await address();
	dom.select(field("#from-account-selector"), "acc-1@example.com");
	await attach();
	await dom.waitFor(() => files()[0]?.[1] === "uploading", "the upload");
	dom.select(field("#from-account-selector"), "acc-2@example.com");
	dom.type(field(SUBJECT), "Dinner");
	await dom.wait(100);
	await reload(WIDE);
	await dom.waitFor(
		() => dom.query<HTMLInputElement>(SUBJECT)?.value === "Dinner",
		"the text",
		5000,
	);
	assert.equal(
		dom.selected(field("#from-account-selector")),
		"acc-2@example.com",
	);
	assert.deepEqual(files(), [["menu.txt", "failed"]]);
	await dom.waitFor(
		() => stored.get("draft-1")?.accountId === "acc-2",
		"the other account",
		5000,
	);
	assert.deepEqual(drafts(), [{ ...LUNCH, subject: "Dinner" }]);
	assert.equal(stored.get("draft-1")?.attachments.length, 1);
});

test("leaves no choice in From behind that was taken back after the page was put aside", async () => {
	accountIds = ["acc-1", "acc-2"];
	onUpload = held;
	await open(WIDE);
	await write();
	await address();
	dom.select(field("#from-account-selector"), "acc-1@example.com");
	await attach();
	await dom.waitFor(() => files()[0]?.[1] === "uploading", "the upload");
	await dom.wait(AUTOSAVE_MS);
	dom.select(field("#from-account-selector"), "acc-2@example.com");
	const aside = (type: string) =>
		dom.dispatch(window, Object.assign(new Event(type), { persisted: true }));
	aside("pagehide");
	aside("pageshow");
	dom.select(field("#from-account-selector"), "acc-1@example.com");
	const draft = window.location.pathname;
	await act(() => history.push("/mail/inbox"));
	await dom.waitFor(() => dom.query(SUBJECT) === null, "the inbox", 5000);
	await act(() => history.push(draft));
	await dom.waitFor(
		() => dom.query<HTMLInputElement>(SUBJECT)?.value === "Lunch",
		"the draft",
		5000,
	);
	assert.equal(
		dom.selected(field("#from-account-selector")),
		"acc-1@example.com",
	);
});
