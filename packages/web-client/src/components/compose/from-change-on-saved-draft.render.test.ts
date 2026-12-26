/**
 * The composer let the person pick another From account on a saved draft and
 * never told the server, so the mail left from the first account.
 *
 * The stub keeps a draft the way the server does: another account gives it
 * another id, the old id is gone, and a send takes what is stored.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { setTimeout } from "node:timers/promises";
import { BroadcastChannel } from "node:worker_threads";
import { outboxOperationsListOutboxMessagesQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { onlineManager } from "@tanstack/react-query";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { indexedDB } from "fake-indexeddb";
import { act, createElement, useState } from "react";
import { hasUnsavedEdits } from "../../hooks/useSaveDraft";
import { newOpenDraft } from "../../lib/open-draft";
import { installSession } from "../../lib/session";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";
import { ErrorBannerProvider } from "../ui/ErrorBannerProvider";
import { type CloseAnswer, ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";
import "../../lib/client";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;
Object.defineProperty(globalThis, "sessionStorage", {
	configurable: true,
	value: window.sessionStorage,
});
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
	signInUrl: "/",
	stop: () => {},
	sessionUrl: "/api/session",
});
globalThis.BroadcastChannel = originalChannel;

const AUTOSAVE_MS = 2300;

const accounts = ["first", "second"].map((name) => ({
	accountId: `acc-${name}`,
	email: `${name}@example.com`,
	smtpEnabled: true,
})) as unknown as RemitImapAccountResponse[];
const [first, second] = accounts;
assert.ok(first && second);

const csv = {
	outboxAttachmentId: "file-1",
	filename: "numbers.csv",
	contentId: "file-1@remit",
	contentType: "text/csv",
	contentUrl: "https://content.test/file-1",
	sizeBytes: 5,
	state: "Stored",
};
const late = { ...csv, outboxAttachmentId: "file-2", filename: "late.csv" };
const savedDraft = {
	outboxMessageId: "draft-1",
	accountId: first.accountId,
	fromAddress: first.email,
	toAddresses: ["friend@example.com"],
	ccAddresses: [],
	bccAddresses: [],
	subject: "Numbers",
	textBody: "See you Thursday.",
	htmlBody: "",
	references: [],
	attachments: [csv],
	status: "draft",
};
type Stored = typeof savedDraft & { lastError?: string };

let harness: DomHarness;
let http: HttpMock;
let stored: Stored;
let sent: Stored[];
let openId: string | undefined;
let openDraft: (id: string | undefined) => void;
/** Answers a request in place of the server, or holds it back. */
let onUpdate: (call: HttpCall) => unknown;
let onUpload: () => Promise<void>;
/** The connection goes once a call to this address has its answer. */
let offlineAfter: string | undefined;
const closeRequestRef: { current: (() => Promise<CloseAnswer>) | null } = {
	current: null,
};

afterEach(() => {
	harness.close();
	http.restore();
	window.sessionStorage.clear();
	mock.restoreAll();
	onlineManager.setOnline(true);
});

const update = ({ body = {} }: HttpCall): Stored => {
	const { accountId, attachmentIds, ...edit } = body;
	const kept = attachmentIds as string[] | undefined;
	stored = {
		...stored,
		...edit,
		attachments: stored.attachments.filter(
			(file) => kept?.includes(file.outboxAttachmentId) ?? true,
		),
	};
	const chosen = accounts.find((account) => account.accountId === accountId);
	if (chosen && chosen.accountId !== stored.accountId) {
		stored = {
			...stored,
			outboxMessageId: `${stored.outboxMessageId}-moved`,
			accountId: chosen.accountId,
			fromAddress: chosen.email,
		};
	}
	return stored;
};

const answer = async (call: HttpCall): Promise<unknown> => {
	if (!onlineManager.isOnline()) throw new TypeError("Failed to fetch");
	if (offlineAfter && call.url.endsWith(offlineAfter))
		onlineManager.setOnline(false);
	if (call.path === "/api/session") return { partitionKey: "P" };
	if (call.path.endsWith("/config")) return { accounts };
	if (call.url.startsWith("https://upload.test")) return onUpload();
	const [, id] = /\/(draft-[^/]+)/.exec(call.path) ?? [];
	if (id === "draft-other")
		return { ...savedDraft, outboxMessageId: id, subject: "Other" };
	if (id !== stored.outboxMessageId) {
		return httpError(404, `OutboxMessage not found: ${id}`);
	}
	if (call.path.endsWith("/send")) sent.push(stored);
	if (call.path.endsWith("/attachments")) {
		return {
			...late,
			uploadUrl: "https://upload.test/late",
			// Without time left, it is renewed before the upload.
			uploadExpiresAt:
				Date.now() / 1000 + (offlineAfter === "/attachments" ? 0 : 900),
		};
	}
	if (call.path.endsWith("/complete")) {
		stored = { ...stored, attachments: [...stored.attachments, late] };
		return late;
	}
	if (call.method !== "PATCH") return stored;
	return (await onUpdate(call)) ?? update(call);
};

const Composer = () => {
	const [id, setId] = useState<string | undefined>("draft-1");
	openId = id;
	openDraft = (next) => act(() => setId(next));
	if (!id) return null;
	return createElement(ComposeForm, {
		mode: "new",
		account: first,
		outboxMessageId: id,
		closeRequestRef,
		onDraftCreated: setId,
		onClose: () => setId(undefined),
	});
};

const mount = async (): Promise<void> => {
	http = mockFetch(answer);
	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: createRouter({
				routeTree: createRootRoute(),
				history: createMemoryHistory({ initialEntries: ["/"] }),
			}) as unknown as AnyRouter,
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(
				ErrorBannerProvider,
				null,
				createElement(ComposeProvider, null, createElement(Composer)),
			),
		}),
	);
	await harness.waitFor(() => subject().value !== "", "the draft is on screen");
	await harness.wait(50);
};

const open = async (draft: Partial<Stored> = {}): Promise<void> => {
	stored = { ...savedDraft, ...draft };
	sent = [];
	onUpdate = () => undefined;
	onUpload = async () => {};
	offlineAfter = undefined;
	await mount();
};

const subject = (): HTMLInputElement => {
	const field = harness.query<HTMLInputElement>("input[data-subject-field]");
	assert.ok(field);
	return field;
};
const from = () => {
	const picker = harness.query("#from-account-selector");
	assert.ok(picker);
	return picker;
};
const chooseFrom = (account: RemitImapAccountResponse) => {
	harness.select(from(), account.email);
	assert.equal(harness.selected(from()), account.email);
};
const updates = () => http.calls.filter((call) => call.method === "PATCH");
const pressSend = async () => {
	harness.click(harness.byText("button", "Send"));
	await harness.wait(300);
};

/** Nothing went out, what was typed is stored, and From still shows the choice. */
const assertKeptOnFirst = (typed: string) => {
	assert.deepEqual(sent, []);
	assert.equal(openId, "draft-1");
	assert.equal(stored.subject, typed);
	assert.equal(stored.accountId, first.accountId);
	assert.equal(subject().value, typed);
	assert.equal(harness.selected(from()), second.email);
};

describe("a saved draft whose From is changed", () => {
	it("is sent from the account on screen, with its text and its file", async () => {
		await open();
		harness.type(subject(), "Typed before Send");
		chooseFrom(second);
		await pressSend();

		assert.deepEqual(sent, [
			{
				...savedDraft,
				outboxMessageId: "draft-1-moved",
				accountId: second.accountId,
				fromAddress: second.email,
				subject: "Typed before Send",
				missingOriginalId: null,
			},
		]);
		assert.equal(openId, undefined);
	});

	it("is saved under its new id, and what is typed meanwhile follows", async () => {
		await open();
		let release = () => {};
		const held = new Promise<void>((resolve) => {
			release = resolve;
		});
		onUpdate = () => held;
		chooseFrom(second);
		await harness.waitFor(() => updates().length === 1, "the save", 4000);
		harness.type(subject(), "Typed meanwhile");
		release();
		await harness.waitFor(() => openId === "draft-1-moved", "the new id");
		assert.equal(subject().value, "Typed meanwhile");
		assert.match(harness.text(), /numbers\.csv/);

		await harness.wait(AUTOSAVE_MS);
		assert.equal(stored.subject, "Typed meanwhile");
		assert.equal(updates().length, 2);
		await pressSend();
		assert.deepEqual(
			sent.map(({ accountId, subject: text }) => [accountId, text]),
			[[second.accountId, "Typed meanwhile"]],
		);
	});

	/** Text typed while the draft moves, by someone who then leaves for `next`. */
	const leaveDuringTheMove = async (next: string | undefined) => {
		await open();
		const list = outboxOperationsListOutboxMessagesQueryKey();
		harness.queryClient.setQueryData(list, {
			items: [],
			continuationToken: undefined,
		});
		let release = () => {};
		const held = new Promise<void>((resolve) => {
			release = resolve;
		});
		onUpdate = () => held;
		chooseFrom(second);
		await harness.waitFor(() => updates().length === 1, "the save", 4000);
		harness.type(subject(), "Typed meanwhile");
		openDraft(next);
		release();
		await harness.wait(300);
		assert.equal(stored.outboxMessageId, "draft-1-moved");
		assert.equal(harness.queryClient.getQueryState(list)?.isInvalidated, true);
		assert.equal(
			hasUnsavedEdits(newOpenDraft("draft-1"), { name: "compose" }),
			false,
		);
	};

	it("keeps what was typed meanwhile when another draft is opened", async () => {
		await leaveDuringTheMove("draft-other");
		assert.equal(openId, "draft-other");
		assert.equal(subject().value, "Other");

		openDraft("draft-1-moved");
		await harness.waitFor(
			() => subject().value === "Typed meanwhile",
			"the text comes back",
		);
		await harness.wait(AUTOSAVE_MS);
		assert.equal(stored.subject, "Typed meanwhile");
	});

	it("saves what was typed meanwhile when the composer is closed", async () => {
		await leaveDuringTheMove(undefined);
		await harness.wait(AUTOSAVE_MS);
		assert.equal(stored.subject, "Typed meanwhile");
		assert.equal(
			hasUnsavedEdits(newOpenDraft("draft-1-moved"), { name: "compose" }),
			false,
		);
	});

	it("is sent from the last choice, made while the one before is saved", async () => {
		await open();
		let release = () => {};
		const held = new Promise<void>((resolve) => {
			release = resolve;
		});
		onUpdate = () => held;
		chooseFrom(second);
		await harness.waitFor(() => updates().length === 1, "the save", 4000);
		chooseFrom(first);
		harness.click(harness.byText("button", "Send"));
		release();
		await harness.wait(300);

		assert.deepEqual(
			sent.map(({ accountId }) => accountId),
			[first.accountId],
		);
	});

	const addFile = () => {
		const input = harness.query<HTMLInputElement>('input[type="file"]');
		assert.ok(input);
		Object.defineProperty(input, "files", {
			configurable: true,
			value: [new File(["1,2"], "late.csv")],
		});
		harness.dispatch(input, new window.Event("change", { bubbles: true }));
	};
	const holdUpload = () => {
		let finish = () => {};
		onUpload = () =>
			new Promise((resolve) => {
				finish = resolve;
			});
		addFile();
		return () => finish();
	};

	const ways = {
		"another draft is opened": () => openDraft("draft-other"),
		"it is closed": () => openDraft(undefined),
	};
	const closeOnPhone = () =>
		void closeRequestRef.current?.().then((answer) => {
			assert.equal(answer, true);
			openDraft(undefined);
		});
	const changes = {
		"a file is removed": () =>
			harness.click(harness.byLabel("Remove numbers.csv")),
		"a file is added": addFile,
	};
	for (const [way, leave] of Object.entries(ways)) {
		for (const [change, changeFiles] of Object.entries(changes)) {
			// Opening another draft gives an upload up.
			const added = way === "it is closed" ? [csv, late] : [csv];
			const left = change === "a file is removed" ? [] : added;

			it(`keeps the choice when ${change} during its save and ${way}`, async () => {
				await open();
				let release = () => {};
				const held = new Promise<void>((resolve) => {
					release = resolve;
				});
				onUpdate = () => held;
				chooseFrom(second);
				await harness.waitFor(() => updates().length === 1, "the save", 4000);
				changeFiles();
				await harness.wait(50);
				leave();
				release();
				await harness.wait(AUTOSAVE_MS);

				assert.equal(stored.accountId, second.accountId);
				assert.deepEqual(stored.attachments, left);
			});
		}
	}

	for (const [way, leave] of Object.entries({
		...ways,
		"it is closed on a phone": closeOnPhone,
	})) {
		it(`keeps the choice when a file is removed before its save and ${way}`, async () => {
			await open();
			let release = () => {};
			const held = new Promise<void>((resolve) => {
				release = resolve;
			});
			onUpdate = ({ body }) => (body?.attachmentIds ? held : undefined);
			chooseFrom(second);
			changes["a file is removed"]();
			await harness.wait(50);
			leave();
			await harness.wait(AUTOSAVE_MS);
			assert.equal(stored.accountId, first.accountId);
			release();
			await harness.wait(300);

			assert.equal(stored.accountId, second.accountId);
			assert.deepEqual(stored.attachments, []);
		});
	}

	for (const [way, leave] of Object.entries({
		"it is closed": ways["it is closed"],
		"it is closed on a phone": closeOnPhone,
	})) {
		it(`keeps a file that is added during a save of the text when ${way}`, async () => {
			await open();
			let release = () => {};
			const held = new Promise<void>((resolve) => {
				release = resolve;
			});
			onUpdate = () => held;
			harness.type(subject(), "Typed first");
			await harness.waitFor(() => updates().length === 1, "the save", 4000);
			chooseFrom(second);
			const finish = holdUpload();
			await harness.wait(50);
			leave();
			release();
			await harness.wait(AUTOSAVE_MS);
			finish();
			await harness.wait(300);

			assert.equal(stored.accountId, second.accountId);
			assert.deepEqual(stored.attachments, [csv, late]);
		});

		it(`moves after a file that is still uploading when ${way}`, async () => {
			await open();
			const finish = holdUpload();
			chooseFrom(second);
			await harness.wait(50);
			leave();
			await harness.wait(AUTOSAVE_MS);
			assert.equal(stored.accountId, first.accountId);

			finish();
			await harness.wait(300);
			assert.equal(stored.accountId, second.accountId);
			assert.deepEqual(stored.attachments, [csv, late]);
		});
	}

	for (const [moment, lastAnswer] of Object.entries({
		"before a file is added": undefined,
		"before its upload is renewed": "/attachments",
		"during its upload": "/late",
	})) {
		it(`doesn't leave Close waiting when the connection goes ${moment}`, async () => {
			await open();
			if (lastAnswer) offlineAfter = lastAnswer;
			else onlineManager.setOnline(false);
			chooseFrom(second);
			addFile();
			await harness.waitFor(() => !onlineManager.isOnline(), "that moment");

			const closing = closeRequestRef.current?.();
			const answered = await Promise.race([closing, setTimeout(500)]);
			assert.match(JSON.stringify(answered), /saveFailed/);
			assert.match(harness.text(), /late\.csv.*Try again/);
		});
	}

	it("isn't saved over newer text when remit refuses the account", async () => {
		await open();
		onUpdate = ({ body }) => {
			if (!body?.accountId) return undefined;
			stored = { ...stored, subject: "From the phone" };
			return httpError(403, "Not from this account.");
		};
		harness.type(subject(), "From here");
		chooseFrom(second);
		await harness.wait(AUTOSAVE_MS);

		assert.equal(stored.subject, "From the phone");
		assert.equal(subject().value, "From here");
		assert.match(harness.text(), /so your text here isn't saved/);
	});

	it("waits for a file that is still uploading when somebody keeps this text", async () => {
		await open();
		const finish = holdUpload();
		chooseFrom(second);
		stored = { ...stored, subject: "From the phone" };
		harness.type(subject(), "From here");
		await harness.wait(AUTOSAVE_MS);
		harness.click(harness.byText("button", "Keep mine"));
		await harness.wait(AUTOSAVE_MS);
		assert.equal(stored.subject, "From here");
		assert.equal(openId, "draft-1");

		finish();
		await harness.waitFor(() => openId === "draft-1-moved", "the move", 4000);
	});

	it("waits for a file that is still uploading, and a file can go after it", async () => {
		await open();
		const finish = holdUpload();
		chooseFrom(second);
		await harness.wait(AUTOSAVE_MS);
		assert.equal(openId, "draft-1");
		assert.equal(harness.selected(from()), second.email);

		finish();
		await harness.waitFor(() => openId === "draft-1-moved", "the move", 4000);
		harness.click(harness.byLabel("Remove numbers.csv"));
		await harness.wait(100);
		assert.deepEqual(stored.attachments, [late]);
		assert.doesNotMatch(harness.text(), /could not be removed/);
	});

	it("is discarded under its new id when that lands after the press", async () => {
		await open();
		let release = () => {};
		onUpdate = () =>
			new Promise<void>((resolve) => {
				release = resolve;
			});
		chooseFrom(second);
		await harness.waitFor(() => updates().length === 1, "the save", 4000);
		harness.click(harness.byLabel("Discard"));
		release();
		await harness.wait(100);

		assert.deepEqual(
			http.calls
				.filter((call) => call.method === "DELETE")
				.map((call) => call.path.split("/").at(-1)),
			["draft-1-moved"],
		);
	});

	it("keeps the choice when the save fails and the page reloads", async () => {
		await open();
		onUpdate = () => httpError(500);
		harness.type(subject(), "Typed before the reload");
		chooseFrom(second);
		await harness.wait(AUTOSAVE_MS);

		harness.close();
		http.restore();
		onUpdate = () => undefined;
		await mount();
		assert.equal(harness.selected(from()), second.email);
		assert.equal(subject().value, "Typed before the reload");
		await harness.waitFor(() => openId === "draft-1-moved", "the move", 4000);
	});
});

describe("a From change that the server refuses", () => {
	const reason = "This is a calendar message. Choose that account again.";
	const refuse = (status: number, message: string) => (call: HttpCall) =>
		call.body?.accountId ? httpError(status, message) : undefined;

	it("keeps the text and says why, and Send asks again", async () => {
		await open();
		onUpdate = refuse(409, reason);
		chooseFrom(second);
		harness.type(subject(), "Typed first");
		await harness.wait(AUTOSAVE_MS);
		assertKeptOnFirst("Typed first");
		assert.match(harness.text(), /Couldn't change From/);
		assert.ok(harness.text().includes(reason));

		harness.type(subject(), "Typed later");
		await harness.wait(AUTOSAVE_MS);
		assertKeptOnFirst("Typed later");
		assert.equal(updates().length, 3);

		await pressSend();
		assertKeptOnFirst("Typed later");
		assert.match(harness.text(), /Couldn't send message/);

		assert.doesNotMatch(harness.text(), /Couldn't change From/);
		chooseFrom(first);
		assert.doesNotMatch(harness.text(), /Couldn't send message/);
		await pressSend();
		assert.deepEqual(
			sent.map(({ accountId }) => accountId),
			[first.accountId],
		);
	});

	/** The refusal comes once the returned function is called. */
	const refuseLater = () => {
		let release = () => {};
		const held = new Promise<void>((resolve) => {
			release = resolve;
		});
		onUpdate = async (call) => {
			await held;
			return refuse(409, reason)(call);
		};
		return release;
	};

	it("says that Send was refused when another draft is open by then", async () => {
		await open();
		const release = refuseLater();
		chooseFrom(second);
		await pressSend();
		openDraft("draft-other");
		release();
		await harness.wait(300);
		assert.deepEqual(sent, []);
		assert.match(harness.text(), /Couldn't send message/);
		assert.match(harness.text(), /"Numbers" is still in Drafts\./);
	});

	it("says nothing about an older choice once the mail is sent", async () => {
		await open();
		const release = refuseLater();
		chooseFrom(second);
		await harness.waitFor(() => updates().length === 1, "the save", 4000);
		chooseFrom(first);
		harness.click(harness.byText("button", "Send"));
		release();
		await harness.wait(300);
		assert.equal(sent.length, 1);
		assert.doesNotMatch(harness.text(), /Couldn't/);
	});

	const refusals = {
		"a mail that was sent before": {
			draft: { status: "failed", lastError: "550 refused" },
			respond: refuse(409, "already handed to a send"),
			says: /You already tried to send this message from first@example\.com/,
		},
		"an account that is being removed": {
			draft: {},
			respond: refuse(404, "Account not found: acc-second"),
			says: /The account you chose in From is no longer here/,
		},
		"a server that doesn't know the field": {
			draft: {},
			respond: (call: HttpCall) => {
				delete call.body?.accountId;
			},
			says: /This server can't change From on a saved draft yet/,
		},
	};
	for (const [name, { draft, respond, says }] of Object.entries(refusals)) {
		it(`sends nothing for ${name}`, async () => {
			await open(draft);
			onUpdate = respond;
			harness.type(subject(), "Typed first");
			chooseFrom(second);
			await pressSend();

			assertKeptOnFirst("Typed first");
			assert.match(harness.text(), says);
			assert.doesNotMatch(harness.text(), /not found|This draft is no longer/);
		});
	}
});
