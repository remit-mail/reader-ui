/**
 * What the composer does when it is closed, or when the server's answer is lost,
 * while a message is being saved or sent. The typed text stays, one message stays
 * one draft, and what the screen says is true.
 *
 * The stub does what the server does: only a draft, or a mail that failed or may
 * have been sent, takes an edit or a send, and an edit makes it a draft again.
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { setTimeout } from "node:timers/promises";
import { BroadcastChannel } from "node:worker_threads";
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
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";
import { assertReportsHoldNoMail } from "../../test-support/public-report";
import { ErrorBannerProvider } from "../ui/ErrorBannerProvider";
import { type CloseAnswer, ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";
import "../../lib/client";
import { dropWaitingText, waitingTexts } from "../../hooks/useSaveDraft";
import { textIdOf } from "../../lib/draft-text";
import { installSession } from "../../lib/session";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;

const AUTOSAVE_MS = 2200;
const account = {
	accountId: "acc-1",
	email: "me@example.com",
	smtpEnabled: true,
} as unknown as RemitImapAccountResponse;

const message = (outboxMessageId: string, subject: string) => ({
	outboxMessageId,
	accountId: account.accountId,
	fromAddress: account.email,
	toAddresses: ["friend@example.com"],
	ccAddresses: [] as string[],
	bccAddresses: [] as string[],
	subject,
	textBody: "Body",
	htmlBody: "",
	references: [],
	attachments: [] as Record<string, unknown>[],
	status: "draft",
	lastError: undefined as string | undefined,
});

let harness: DomHarness;
let http: HttpMock;
let stored: Map<string, ReturnType<typeof message>>;
let delivered: string[];
let closed: number;
let created = 0;
let run = 0;
/** Without it the check of the session fails. */
let session: Promise<{ partitionKey: string }> | undefined;
/** What happens to a call before or instead of its answer. */
let onCall: (call: HttpCall) => unknown;
let show: (what: { isOpen: boolean; id?: string }) => void;
const closeRequestRef: { current: (() => Promise<CloseAnswer>) | null } = {
	current: null,
};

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

const isSend = (call: HttpCall) => call.path.endsWith("/send");
const isWrite = ({ method, path }: HttpCall) =>
	method === "PATCH" || (method === "POST" && path.endsWith("/outbox"));
const isRead = ({ method, path }: HttpCall) =>
	method === "GET" && path.includes("/outbox/");
const lost = (): never => {
	throw new TypeError("Failed to fetch");
};
/** The connection goes with the Send, so nothing can be read after it either. */
const loseFromSendOn = (onSend: (call: HttpCall) => unknown) => {
	let isAway = false;
	return async (call: HttpCall) => {
		if (isSend(call)) {
			isAway = true;
			await onSend(call);
		}
		if (isSend(call) || (isAway && isRead(call))) lost();
	};
};

/** The draft that each `draftKey` made. */
const keyed = new Map<unknown, string>();
const change = (call: HttpCall): unknown => {
	if (call.path.endsWith("/config")) return { accounts: [account] };
	if (call.path === "/api/session") return session ?? lost();
	if (call.method === "POST" && call.path.endsWith("/outbox")) {
		const before = keyed.get(call.body?.draftKey);
		if (before) return stored.get(before);
		created += 1;
		const draft = { ...message(`new-${created}`, ""), ...call.body };
		keyed.set(call.body?.draftKey, draft.outboxMessageId);
		stored.set(draft.outboxMessageId, draft);
		return draft;
	}
	const [, id = ""] = /\/outbox\/([^/]+)/.exec(call.path) ?? [];
	if (!id) return { items: [...stored.values()] };
	const found = stored.get(id);
	if (!found) return httpError(404, `OutboxMessage not found: ${id}`);
	if (call.method === "GET") return found;
	if (["queued", "sending", "sent"].includes(found.status))
		return httpError(409, `This message is already ${found.status}.`);
	if (call.method === "DELETE") stored.delete(id);
	if (call.method === "PATCH")
		Object.assign(found, call.body, { status: "draft" });
	if (isSend(call)) {
		found.status = "queued";
		delivered.push(found.subject);
	}
	return { ...found };
};

const Composer = ({ start }: { start: string | undefined }) => {
	const [{ isOpen, id }, setState] = useState<{ isOpen: boolean; id?: string }>(
		{ isOpen: true, id: start },
	);
	show = (what) => act(() => setState(what));
	if (!isOpen) return null;
	return createElement(ComposeForm, {
		mode: "new",
		account,
		outboxMessageId: id,
		onDraftCreated: (next) => setState({ isOpen: true, id: next }),
		onClose: () => {
			closed += 1;
			setState({ isOpen: false });
		},
		closeRequestRef,
	});
};

const mount = async (start?: string): Promise<void> => {
	http = mockFetch(async (call) => {
		const instead = await onCall(call);
		return instead ?? change(call);
	});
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
				createElement(
					ComposeProvider,
					null,
					createElement(Composer, { start }),
				),
			),
		}),
	);
	if (start) await harness.waitFor(() => subject().value !== "", "the draft");
	await harness.wait(50);
};

let saved: string;
beforeEach(() => {
	run += 1;
	saved = `saved-${run}`;
	stored = new Map([[saved, message(saved, "Invoice")]]);
	delivered = [];
	closed = 0;
	onCall = () => undefined;
	session = undefined;
	sessionStorage.clear();
	for (const { key } of waitingTexts()) dropWaitingText(key);
	window.history.replaceState(null, "", "/mail/inbox/compose");
});
afterEach(() => {
	assertReportsHoldNoMail();
	harness.close();
	http.restore();
});

const subject = (): HTMLInputElement => {
	const field = harness.query<HTMLInputElement>("input[data-subject-field]");
	assert.ok(field, "the composer is open");
	return field;
};
const isOpen = () => harness.query("input[data-subject-field]") !== null;
const press = (label: string) => harness.click(harness.byText("button", label));
const discard = () => harness.click(harness.byLabel("Discard"));
const UNSAVED = /Your message has unsaved content/;
const asked = () =>
	harness.waitFor(() => UNSAVED.test(harness.text()), "the question", 2000);
const writeNew = (text: string) => {
	const to = harness.query<HTMLInputElement>("#address-field-To");
	assert.ok(to);
	harness.type(to, "friend@example.com");
	harness.dispatch(
		to,
		new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
	);
	harness.type(subject(), text);
};
/** Close and Back both leave the composer's address before it goes. */
const leave = () => {
	window.history.replaceState(null, "", "/mail/inbox");
	show({ isOpen: false });
};
const compose = async (at = "/mail/inbox/compose") => {
	window.history.replaceState(null, "", at);
	show({ isOpen: true });
	await harness.wait(50);
};
/** The calls that match get their answer when `answer` is called. */
const hold = (
	matches: (call: HttpCall) => boolean,
	instead?: () => unknown,
) => {
	let answer = () => {};
	const held = new Promise<void>((resolve) => {
		answer = resolve;
	});
	onCall = (call) => (matches(call) ? held.then(instead) : undefined);
	return () => answer();
};
const saysNothing = () => {
	onCall = (call) => (isWrite(call) ? lost() : undefined);
};
const signedIn = () => Promise.resolve({ partitionKey: "tenant" });
const newId = () => [...stored.keys()].find((id) => id !== saved);
const drafts = () =>
	[...stored.values()]
		.filter(({ outboxMessageId }) => outboxMessageId !== saved)
		.map((draft) => draft.subject);

describe("closing a message", () => {
	it("doesn't save or ask anything while the message is being sent", async () => {
		await mount(saved);
		let answer = () => {};
		const held = new Promise<undefined>((resolve) => {
			answer = () => resolve(undefined);
		});
		onCall = (call) => (isSend(call) ? held : undefined);
		harness.type(subject(), "Invoice 2");
		press("Send");
		await harness.waitFor(() => http.calls.some(isSend), "the send");
		const before = http.calls.filter(isWrite).length;

		assert.equal(await closeRequestRef.current?.(), true);
		assert.equal(http.calls.filter(isWrite).length, before);
		answer();
		await harness.waitFor(() => delivered.length === 1, "the delivery");
	});

	for (const start of ["saved", "new"])
		it(`says nothing about a ${start} message that was thrown away during a save that fails`, async () => {
			await mount(start === "saved" ? saved : undefined);
			const lose = hold(isWrite, lost);
			if (start === "saved") harness.type(subject(), "Invoice 2");
			else writeNew("Lunch");
			await harness.waitFor(() => http.calls.some(isWrite), "the save", 4000);
			discard();
			assert.equal(closed, 1);
			lose();
			await harness.wait(100);

			assert.doesNotMatch(harness.text(), /Couldn't save draft/);
		});

	it("says where the text is, until it is on the screen again", async () => {
		await mount();
		onCall = (call) => (isWrite(call) ? lost() : undefined);
		writeNew("Lunch");
		leave();
		await compose();
		await harness.wait(AUTOSAVE_MS);
		assert.match(
			harness.text(),
			/"Lunch" may not have been saved\. .* Open it from Drafts in this tab\./,
		);
		assert.deepEqual(
			waitingTexts().map((text) => text.subject),
			["Lunch"],
		);

		onCall = () => undefined;
		leave();
		await compose();
		assert.equal(subject().value, "Lunch");
		assert.doesNotMatch(harness.text(), /Couldn't save draft/);
		await harness.wait(AUTOSAVE_MS);
		assert.deepEqual(drafts(), ["Lunch"]);
	});

	it("makes one draft of a new message whose first save arrived without an answer", async () => {
		await mount();
		onCall = (call) => {
			if (!isWrite(call)) return;
			change(call);
			lost();
		};
		writeNew("Lunch");
		await harness.waitFor(() => drafts().length === 1, "the save", 4000);
		onCall = () => undefined;
		harness.type(subject(), "Lunch on Friday");
		await harness.wait(AUTOSAVE_MS);

		assert.deepEqual(drafts(), ["Lunch on Friday"]);
	});

	it("says which message a failed save was about, after the composer closed", async () => {
		await mount(saved);
		onCall = (call) => (isWrite(call) ? lost() : undefined);
		harness.type(subject(), "Invoice 2");
		leave();
		await harness.wait(AUTOSAVE_MS);

		assert.match(harness.text(), /Couldn't save draft/);
		assert.match(harness.text(), /"Invoice 2" may not have been saved\./);
		assert.doesNotMatch(harness.text(), /Failed to fetch/);
		onCall = () => undefined;
		show({ isOpen: true, id: saved });
		await harness.waitFor(() => subject().value === "Invoice 2", "its text");
		await harness.wait(AUTOSAVE_MS);
		assert.equal(stored.get(saved)?.subject, "Invoice 2");
	});

	it("makes one draft of a new message that closes during its first save", async () => {
		await mount();
		writeNew("Lunch");
		leave();
		await compose();
		assert.equal(subject().value, "");
		await harness.wait(AUTOSAVE_MS);

		assert.deepEqual(drafts(), ["Lunch"]);
	});

	it("goes on with the same draft when the layout changes during its first save", async () => {
		await mount();
		writeNew("Lunch");
		show({ isOpen: false });
		show({ isOpen: true });
		await harness.waitFor(() => subject().value === "Lunch", "its text");
		harness.type(subject(), "Lunch on Friday");
		await harness.wait(2 * AUTOSAVE_MS);

		assert.deepEqual(drafts(), ["Lunch on Friday"]);
	});

	it("keeps the text when the first save answers before the new layout is ready", async () => {
		session = signedIn();
		await mount();
		writeNew("Lunch");
		const answer = hold(isWrite);
		await harness.waitFor(() => http.calls.some(isWrite), "the save", 4000);
		let checked = () => {};
		session = new Promise((resolve) => {
			checked = () => resolve({ partitionKey: "tenant" });
		});
		show({ isOpen: false });
		show({ isOpen: true });
		answer();
		await harness.wait(100);
		checked();
		await harness.wait(AUTOSAVE_MS);

		assert.equal(subject().value, "Lunch");
		assert.deepEqual(drafts(), ["Lunch"]);
		assert.deepEqual([...stored.values()].at(-1)?.toAddresses, [
			"friend@example.com",
		]);
	});

	it("gives the text back while remit is away, and keeps the next edit too", async () => {
		session = signedIn();
		await mount(saved);
		onCall = (call) =>
			isWrite(call) || call.path === "/api/session" ? lost() : undefined;
		harness.type(subject(), "Invoice 2");
		leave();
		await harness.wait(AUTOSAVE_MS);

		show({ isOpen: true, id: saved });
		await harness.wait(100);
		assert.equal(subject().value, "Invoice 2");
		harness.type(subject(), "Invoice 3");
		leave();
		await harness.wait(AUTOSAVE_MS);

		onCall = () => undefined;
		show({ isOpen: true, id: saved });
		await harness.wait(100);
		assert.equal(subject().value, "Invoice 3");
		await harness.wait(AUTOSAVE_MS);
		assert.equal(stored.get(saved)?.subject, "Invoice 3");
		assert.equal(sessionStorage.getItem(`remit:unsaved-draft:${saved}`), null);
	});

	it("gives a new message without an address back, from any list", async () => {
		await mount();
		saysNothing();
		harness.type(subject(), "Not addressed yet");
		await harness.wait(AUTOSAVE_MS);
		leave();
		await compose("/mail/flagged/compose");
		await harness.waitFor(
			() => subject().value === "Not addressed yet",
			"its text",
		);
		discard();
		await asked();
		press("Discard");
		await compose();
		assert.equal(subject().value, "");
	});

	it("keeps newer text when a file was chosen during a first save that fails", async () => {
		await mount();
		const lose = hold(isWrite, lost);
		writeNew("Lunch");
		await harness.waitFor(() => http.calls.some(isWrite), "the save", 4000);
		const input = harness.query('input[type="file"]');
		assert.ok(input);
		Object.defineProperty(input, "files", {
			configurable: true,
			value: [new File(["menu"], "menu.txt", { type: "text/plain" })],
		});
		harness.dispatch(input, new window.Event("change", { bubbles: true }));
		await harness.wait(50);
		harness.type(subject(), "Lunch on Friday");
		lose();
		await harness.waitFor(
			() => http.calls.filter(isWrite).length === 2,
			"the save for the file",
		);
		await harness.wait(100);
		assert.equal(subject().value, "Lunch on Friday");
		leave();
		assert.deepEqual(
			waitingTexts().map((text) => text.subject),
			["Lunch on Friday"],
		);

		onCall = () => undefined;
		await compose();
		assert.equal(subject().value, "Lunch on Friday");
		await harness.wait(AUTOSAVE_MS);
		assert.deepEqual(drafts(), ["Lunch on Friday"]);
	});
});

describe("Discard", () => {
	const isAsking = () => UNSAVED.test(harness.text());

	it("asks first when a save was refused, and not when all of it is saved", async () => {
		await mount(saved);
		onCall = (call) => (isWrite(call) ? httpError(500) : undefined);
		harness.type(subject(), "Invoice 2");
		await harness.wait(AUTOSAVE_MS);
		onCall = () => undefined;
		discard();
		await asked();
		assert.doesNotMatch(harness.text(), /Couldn't save draft/);
		assert.equal(closed, 0);
		press("Keep editing");
		assert.equal(subject().value, "Invoice 2");

		harness.type(subject(), "Invoice 3");
		await harness.wait(AUTOSAVE_MS);
		assert.equal(stored.get(saved)?.subject, "Invoice 3");
		discard();
		await harness.waitFor(() => !stored.has(saved), "the draft to go");
		assert.equal(isAsking(), false);
		assert.equal(closed, 1);
	});

	for (const start of ["saved", "new"])
		it(`saves nothing first when somebody just typed in a ${start} message`, async () => {
			await mount(start === "saved" ? saved : undefined);
			if (start === "saved") harness.type(subject(), "Invoice 2");
			else writeNew("Lunch");
			discard();
			assert.equal(isAsking(), false);
			assert.equal(closed, 1);
			await harness.wait(AUTOSAVE_MS);
			assert.equal(http.calls.filter(isWrite).length, 0);
			assert.equal(stored.has(saved), start === "new");
		});

	it("doesn't ask about an address that is only half typed", async () => {
		await mount();
		const to = harness.query<HTMLInputElement>("#address-field-To");
		assert.ok(to);
		harness.type(to, "friend@");
		discard();
		assert.equal(isAsking(), false);
		assert.equal(closed, 1);
	});

	it("asks about text that came back unsaved, before anything else is typed", async () => {
		await mount();
		saysNothing();
		harness.type(subject(), "Not addressed yet");
		await harness.wait(AUTOSAVE_MS);
		leave();
		await compose();
		assert.equal(subject().value, "Not addressed yet");
		discard();
		await asked();
		press("Discard");
		await harness.waitFor(() => closed === 1, "the composer to close");
	});

	it("asks about text that came back until a save of it has worked", async () => {
		await mount();
		onCall = (call) => (isWrite(call) ? httpError(500) : undefined);
		writeNew("Lunch");
		leave();
		await harness.waitFor(() => http.calls.some(isWrite), "the save", 4000);
		onCall = () => undefined;
		await compose();
		assert.equal(subject().value, "Lunch");
		discard();
		await asked();
		press("Keep editing");

		await harness.waitFor(() => drafts().length === 1, "the save", 4000);
		await harness.wait(50);
		discard();
		assert.equal(isAsking(), false);
		await harness.waitFor(() => drafts().length === 0, "the draft to go");
	});

	it("goes on when another draft is opened during a save", async () => {
		await mount(saved);
		stored.set("other", message("other", "Other"));
		const answer = hold(isWrite);
		harness.type(subject(), "Invoice 2");
		await harness.waitFor(() => http.calls.some(isWrite), "the save", 4000);
		discard();
		show({ isOpen: true, id: "other" });
		await harness.waitFor(() => subject().value === "Other", "the other one");
		answer();
		await harness.waitFor(() => !stored.has(saved), "the draft to go");
		assert.equal(closed, 1);
		assert.equal(subject().value, "Other");
		assert.ok(stored.has("other"));
	});
});

describe("offline", () => {
	afterEach(() => onlineManager.setOnline(true));

	const loseConnection = () => {
		onlineManager.setOnline(false);
		onCall = (call) => (isWrite(call) ? lost() : undefined);
	};
	const mountWithFile = async () => {
		stored.get(saved)?.attachments.push({
			outboxAttachmentId: "file-1",
			filename: "numbers.csv",
			contentId: "file-1@remit",
			contentType: "text/csv",
			contentUrl: "https://content.test/file-1",
			sizeBytes: 5,
			state: "Stored",
		});
		await mount(saved);
	};
	const removeFile = () => harness.click(harness.byLabel("Remove numbers.csv"));

	for (const isFileRemoved of [false, true])
		it(`doesn't leave Close waiting for the connection${isFileRemoved ? " after a file is removed" : ""}`, async () => {
			await mountWithFile();
			loseConnection();
			if (isFileRemoved) removeFile();
			harness.type(subject(), "Invoice 2");

			const closing = closeRequestRef.current?.();
			assert.deepEqual(await Promise.race([closing, setTimeout(500)]), {
				saveFailed:
					"Remit didn't answer. Keep editing, then close again to save it. Discard throws away what isn't saved.",
			});
		});

	it("says that the draft isn't saved after a file is removed", async () => {
		await mountWithFile();
		loseConnection();
		removeFile();
		harness.type(subject(), "Invoice 2");
		await harness.wait(AUTOSAVE_MS);
		assert.match(harness.text(), /Couldn't save draft/);
	});
});

describe("a Send whose answer is lost", () => {
	it("closes the message when remit has it", async () => {
		await mount(saved);
		onCall = (call) => {
			if (!isSend(call)) return;
			change(call);
			lost();
		};
		press("Send");
		await harness.waitFor(() => closed === 1, "the composer to close");

		assert.deepEqual(delivered, ["Invoice"]);
		assert.doesNotMatch(harness.text(), /Couldn't/);
	});

	it("takes its notice away when the next press sends it", async () => {
		await mount(saved);
		onCall = (call) => (isSend(call) ? lost() : undefined);
		press("Send");
		await harness.waitFor(() => /Press Send again/.test(harness.text()), "it");
		harness.type(subject(), "Invoice 2");
		await harness.wait(AUTOSAVE_MS);
		assert.match(harness.text(), /Press Send again/);
		onCall = () => undefined;
		press("Send");
		await harness.waitFor(() => closed === 1, "the composer to close");
		assert.doesNotMatch(harness.text(), /Couldn't send message/);
	});

	it("keeps what was typed after Send when the mail goes out", async () => {
		await mount(saved);
		const answer = hold(isSend);
		press("Send");
		await harness.waitFor(() => http.calls.some(isSend), "the send");
		harness.type(subject(), "Invoice, corrected");
		answer();
		await harness.waitFor(
			() => /sent without your last changes/.test(harness.text()),
			"what happened to it",
		);
		assert.doesNotMatch(harness.text(), /Draft saved/);
		assert.equal(subject().value, "Invoice, corrected");
		assert.equal(await closeRequestRef.current?.(), true);
		assert.equal(stored.get(saved)?.subject, "Invoice");
		leave();
		await harness.waitFor(() => drafts().length === 1, "the new draft");
		await harness.wait(50);
		assert.deepEqual(drafts(), ["Invoice, corrected"]);
		// The alert that was on the screen said it already.
		assert.doesNotMatch(harness.text(), /last changes/);
	});

	for (const again of [false, true])
		it(`makes a new message of what was typed after Send before it was closed${again ? ", and opened again" : ""}`, async () => {
			await mount(saved);
			const answer = hold(isSend);
			press("Send");
			await harness.waitFor(() => http.calls.some(isSend), "the send");
			if (again) {
				leave();
				show({ isOpen: true, id: saved });
				await harness.wait(100);
			}
			harness.type(subject(), "Invoice, corrected");
			assert.equal(await closeRequestRef.current?.(), true);
			leave();
			answer();
			await harness.waitFor(
				() =>
					/"Invoice" went out without them\. Your text is in Drafts\./.test(
						harness.text(),
					),
				"what happened to it",
			);

			assert.deepEqual(drafts(), ["Invoice, corrected"]);
			await compose();
			assert.equal(subject().value, "");
			assert.deepEqual(delivered, ["Invoice"]);
			assert.equal(stored.get(saved)?.subject, "Invoice");
		});

	for (const [how, isBackAtOnce] of [
		["the layout changes", true],
		["another draft was open", false],
	] as const)
		it(`makes a new message of what was typed after Send when ${how} and the text hasn't loaded yet`, async () => {
			const other = message(`other-${run}`, "Dinner");
			const openAt = (id: string) =>
				window.history.replaceState(null, "", `/mail/inbox/compose/${id}`);
			openAt(saved);
			await mount(saved);
			let answer = () => {};
			const answered = new Promise<undefined>((resolve) => {
				answer = () => resolve(undefined);
			});
			let isReadHeld = false;
			onCall = (call) => {
				if (isSend(call)) return answered;
				if (isRead(call) && isReadHeld) return new Promise(() => {});
			};
			press("Send");
			await harness.waitFor(() => http.calls.some(isSend), "the send");
			harness.type(subject(), "Invoice, corrected");
			if (isBackAtOnce) show({ isOpen: false });
			else {
				stored.set(other.outboxMessageId, other);
				openAt(other.outboxMessageId);
				show({ isOpen: true, id: other.outboxMessageId });
				await harness.waitFor(() => subject().value === "Dinner", "the other");
			}
			isReadHeld = true;
			openAt(saved);
			show({ isOpen: true, id: saved });
			await harness.wait(100);
			assert.equal(subject().value, "");
			answer();
			await harness.waitFor(
				() =>
					/"Invoice" went out without them\. Your text is in Drafts\./.test(
						harness.text(),
					),
				"what happened to it",
			);

			assert.equal(isOpen(), false);
			assert.deepEqual(delivered, ["Invoice"]);
			assert.equal(stored.get(saved)?.subject, "Invoice");
			stored.delete(other.outboxMessageId);
			assert.deepEqual(drafts(), ["Invoice, corrected"]);
		});

	it("shows what was typed after Send again after a new message was open", async () => {
		await mount(saved);
		const answer = hold(isSend);
		press("Send");
		await harness.waitFor(() => http.calls.some(isSend), "the send");
		harness.type(subject(), "Invoice, corrected");
		await compose();
		assert.equal(subject().value, "");
		window.history.replaceState(null, "", `/mail/inbox/compose/${saved}`);
		show({ isOpen: true, id: saved });
		await harness.waitFor(() => subject().value !== "", "the text");
		assert.equal(subject().value, "Invoice, corrected");
		answer();
		await harness.waitFor(
			() => /sent without your last changes/.test(harness.text()),
			"what happened to it",
		);
		leave();
		await harness.waitFor(() => drafts().length === 1, "the new draft");
		assert.deepEqual(drafts(), ["Invoice, corrected"]);
		assert.deepEqual(delivered, ["Invoice"]);
	});

	it("makes one new message of what was typed after Send when the layout changed", async () => {
		window.history.replaceState(null, "", `/mail/inbox/compose/${saved}`);
		await mount(saved);
		const answer = hold(isSend);
		press("Send");
		await harness.waitFor(() => http.calls.some(isSend), "the send");
		harness.type(subject(), "Invoice, corrected");
		show({ isOpen: false });
		show({ isOpen: true, id: saved });
		await harness.waitFor(
			() => subject().value === "Invoice, corrected",
			"what was typed after Send",
		);
		answer();
		await harness.waitFor(
			() => /sent without your last changes/.test(harness.text()),
			"what happened to it",
		);
		assert.deepEqual(drafts(), []);
		leave();
		await harness.waitFor(() => drafts().length > 0, "the new draft");
		await harness.wait(AUTOSAVE_MS);
		assert.deepEqual(drafts(), ["Invoice, corrected"]);
		assert.deepEqual(delivered, ["Invoice"]);
	});

	it("reads the mail before the next Send, so it goes out once", async () => {
		await mount(saved);
		onCall = loseFromSendOn(change);
		press("Send");
		await harness.waitFor(
			() => /Remit didn't answer\. Press Send again\./.test(harness.text()),
			"the banner",
		);
		assert.match(harness.text(), /It won't go out twice\./);
		assert.equal(isOpen(), true);
		assert.equal(await closeRequestRef.current?.(), true);

		// Remit lost track of the mail, and an edit would make it a draft again.
		const mail = stored.get(saved);
		assert.ok(mail);
		mail.status = "unfiled";
		onCall = () => undefined;
		press("Send");
		await harness.waitFor(() => closed === 1, "the composer to close");
		assert.deepEqual(delivered, ["Invoice"]);
		assert.equal(mail.status, "unfiled");
	});

	it("keeps what was typed after it when remit has the mail", async () => {
		await mount(saved);
		onCall = loseFromSendOn(change);
		press("Send");
		await harness.waitFor(() => /didn't answer/.test(harness.text()), "banner");
		const mail = stored.get(saved);
		assert.ok(mail);
		mail.status = "unfiled";
		onCall = () => undefined;
		harness.type(subject(), "Invoice, corrected");
		await harness.wait(AUTOSAVE_MS);

		assert.equal(mail.status, "unfiled");
		assert.equal(mail.subject, "Invoice");
		assert.equal(subject().value, "Invoice, corrected");
		assert.ok(harness.query('[data-testid="compose-draft-gone"]'));
		press("Send");
		await harness.wait(100);
		assert.deepEqual(delivered, ["Invoice"]);
	});

	for (const edit of [undefined, "Invoice, corrected"])
		it(`goes out once when it is opened again before the answer is lost${edit ? ", and changed" : ""}`, async () => {
			await mount(saved);
			const lose = hold(isSend, lost);
			press("Send");
			await harness.waitFor(() => http.calls.some(isSend), "the send");
			leave();
			show({ isOpen: true, id: saved });
			await harness.wait(100);
			if (edit) harness.type(subject(), edit);
			await harness.wait(AUTOSAVE_MS);
			// Remit has it, and says so to nobody.
			const mail = stored.get(saved);
			assert.ok(mail);
			mail.status = "unfiled";
			onCall = (call) => (isRead(call) ? lost() : undefined);
			lose();
			await harness.waitFor(() => /Couldn't/.test(harness.text()), "banner");
			assert.match(
				harness.text(),
				/Press Send again\. It won't go out twice\./,
			);

			onCall = () => undefined;
			press("Send");
			await harness.wait(AUTOSAVE_MS);
			assert.deepEqual(delivered, []);
			assert.equal(mail.status, "unfiled");
			assert.equal(isOpen(), edit !== undefined);
			if (edit) assert.equal(subject().value, edit);
		});

	it("closes the message that was opened again when it did go out", async () => {
		await mount(saved);
		const answer = hold(isSend);
		press("Send");
		await harness.waitFor(() => http.calls.some(isSend), "the send");
		leave();
		show({ isOpen: true, id: saved });
		await harness.wait(100);
		answer();
		await harness.waitFor(() => !isOpen(), "the composer to close");
		assert.deepEqual(delivered, ["Invoice"]);
	});

	for (const during of ["save", "send"] as const)
		it(`closes a new message whose layout changes during the ${during} of its Send`, async () => {
			await mount();
			writeNew("Lunch");
			const matches = during === "save" ? isWrite : isSend;
			const answer = hold(matches);
			press("Send");
			await harness.waitFor(() => http.calls.some(matches), "the call");
			show({ isOpen: false });
			show({ isOpen: true, id: during === "send" ? newId() : undefined });
			await harness.wait(100);
			answer();
			await harness.waitFor(() => !isOpen(), "the composer to close");
			assert.deepEqual(delivered, ["Lunch"]);
			assert.deepEqual(drafts(), ["Lunch"]);
			assert.doesNotMatch(harness.text(), /Couldn't/);
		});

	it("keeps what was typed in it when it was opened again and did go out", async () => {
		await mount(saved);
		const answer = hold(isSend);
		press("Send");
		await harness.waitFor(() => http.calls.some(isSend), "the send");
		leave();
		show({ isOpen: true, id: saved });
		await harness.wait(100);
		harness.type(subject(), "Invoice, corrected");
		answer();
		await harness.waitFor(() => delivered.length === 1, "the delivery");
		await harness.wait(AUTOSAVE_MS);
		assert.ok(harness.query('[data-testid="compose-draft-gone"]'));

		const mail = stored.get(saved);
		assert.ok(mail);
		mail.status = "unfiled";
		assert.equal(await closeRequestRef.current?.(), true);
		leave();
		await harness.waitFor(() => drafts().length === 1, "the new draft");
		assert.deepEqual(drafts(), ["Invoice, corrected"]);
		assert.equal(mail.subject, "Invoice");
		assert.equal(mail.status, "unfiled");
	});

	for (const by of ["save", "Send"])
		it(`saves an edit of a mail from the Outbox after its first ${by} was lost`, async () => {
			const mail = stored.get(saved);
			assert.ok(mail);
			mail.status = "unfiled";
			await mount(saved);
			const answer = hold(isWrite, lost);
			harness.type(subject(), "Invoice, corrected");
			if (by === "Send") press("Send");
			leave();
			answer();
			await harness.waitFor(() => /Couldn't/.test(harness.text()), "banner");

			onCall = () => undefined;
			show({ isOpen: true, id: saved });
			await harness.wait(AUTOSAVE_MS);
			assert.equal(mail.subject, "Invoice, corrected");
			assert.equal(mail.status, "draft");
		});

	it("goes on under the new id when the layout changes while the draft moves", async () => {
		await mount(saved);
		const moved = { ...message(`${saved}-moved`, "Invoice, corrected") };
		const answer = hold(isWrite, () => moved);
		harness.type(subject(), "Invoice, corrected");
		await harness.waitFor(() => http.calls.some(isWrite), "the save", 4000);
		stored.delete(saved);
		show({ isOpen: false });
		show({ isOpen: true, id: saved });
		const isGone = () =>
			harness.query('[data-testid="compose-draft-gone"]') !== null;
		await harness.waitFor(isGone, "the notice");
		stored.set(moved.outboxMessageId, moved);
		answer();
		await harness.waitFor(() => !isGone(), "the notice to go");
		assert.equal(subject().value, "Invoice, corrected");
	});

	it("leaves nothing behind that changes the mail when it is opened later", async () => {
		await mount(saved);
		onCall = loseFromSendOn(change);
		press("Send");
		await harness.waitFor(() => /Press Send again/.test(harness.text()), "it");
		const mail = stored.get(saved);
		assert.ok(mail);
		mail.status = "unfiled";
		onCall = () => undefined;
		press("Send");
		await harness.waitFor(() => closed === 1, "the composer to close");

		show({ isOpen: true, id: saved });
		await harness.wait(AUTOSAVE_MS);
		assert.equal(subject().value, "Invoice");
		assert.equal(mail.status, "unfiled");
	});

	it("doesn't change a mail that remit has with text kept from before a reload", async () => {
		session = signedIn();
		sessionStorage.setItem(
			`remit:unsaved-draft:${saved}`,
			JSON.stringify({
				partitionKey: "tenant",
				mayBeSent: true,
				known: [textIdOf(message(saved, "Invoice"))],
				edits: { ...message(saved, "Invoice, corrected") },
			}),
		);
		const mail = stored.get(saved);
		assert.ok(mail);
		mail.status = "unfiled";
		await mount(saved);
		await harness.wait(AUTOSAVE_MS);

		assert.equal(subject().value, "Invoice, corrected");
		assert.ok(harness.query('[data-testid="compose-draft-gone"]'));
		assert.equal(mail.status, "unfiled");
	});

	for (const [before, matches] of [
		["save", isWrite],
		["Send", isSend],
	] as const)
		it(`says nothing went wrong when the first Send arrives just before the next ${before}`, async () => {
			await mount(saved);
			let late: HttpCall | undefined;
			onCall = (call) => {
				if (!isSend(call)) return;
				late = call;
				lost();
			};
			press("Send");
			await harness.waitFor(
				() => /Press Send again/.test(harness.text()),
				"it",
			);
			onCall = (call) => {
				if (!late || !matches(call)) return;
				change(late);
				late = undefined;
			};
			press("Send");
			await harness.waitFor(() => closed === 1, "the composer to close");
			assert.deepEqual(delivered, ["Invoice"]);
		});

	it("sends it with the next press when remit never got it", async () => {
		await mount(saved);
		onCall = (call) => (isSend(call) ? lost() : undefined);
		press("Send");
		await harness.waitFor(() => /Press Send again/.test(harness.text()), "it");
		onCall = () => undefined;
		press("Send");
		await harness.waitFor(() => closed === 1, "the composer to close");
		assert.deepEqual(delivered, ["Invoice"]);
	});

	it("doesn't say that it wasn't sent when an earlier Send got through", async () => {
		await mount(saved);
		onCall = (call) => (isSend(call) ? lost() : undefined);
		press("Send");
		await harness.waitFor(() => /Press Send again/.test(harness.text()), "it");
		const refuse = hold(isSend, () => {
			onCall = (call) => (isRead(call) ? lost() : undefined);
			return httpError(409, "This message is already queued.");
		});
		press("Send");
		await harness.waitFor(
			() => http.calls.filter(isSend).length === 2,
			"the second Send",
		);
		leave();
		refuse();
		await harness.waitFor(() => /already queued/.test(harness.text()), "it");
		assert.match(harness.text(), /"Invoice" may not have been sent\./);
	});

	it("doesn't bring back older text that nobody could check when a Send is refused", async () => {
		sessionStorage.setItem(
			`remit:unsaved-draft:${saved}`,
			JSON.stringify({
				partitionKey: "tenant",
				edits: { ...message(saved, "Older") },
			}),
		);
		await mount(saved);
		harness.type(subject(), "Newer");
		onCall = (call) => (isSend(call) ? httpError(400, "Refused.") : undefined);
		press("Send");
		await harness.waitFor(() => /Refused\./.test(harness.text()), "it");
		leave();
		show({ isOpen: true, id: saved });
		await harness.wait(AUTOSAVE_MS);
		assert.equal(subject().value, "Newer");
		assert.equal(stored.get(saved)?.subject, "Newer");
	});

	it("gives remit's reason when remit could not send it", async () => {
		await mount(saved);
		onCall = (call) => {
			if (!isSend(call)) return;
			Object.assign(stored.get(saved) ?? {}, {
				status: "failed",
				lastError: "It was not sent. Send it again.",
			});
			return httpError(500, "Internal server error");
		};
		press("Send");
		await harness.waitFor(
			() => /It was not sent\. Send it again\./.test(harness.text()),
			"the reason",
		);
		assert.doesNotMatch(harness.text(), /Internal server error/);
		assert.equal(isOpen(), true);
	});

	it("keeps what was typed in a new message whose first save failed", async () => {
		await mount();
		let answer = () => {};
		const held = new Promise<void>((resolve) => {
			answer = resolve;
		});
		onCall = (call) => (isWrite(call) ? held.then(lost) : undefined);
		writeNew("Lunch");
		press("Send");
		await harness.waitFor(() => http.calls.some(isWrite), "the save");
		harness.type(subject(), "Lunch on Friday");
		leave();
		answer();
		await harness.waitFor(() => /Couldn't send/.test(harness.text()), "it");
		assert.match(harness.text(), /"Lunch" wasn't sent\./);

		onCall = () => undefined;
		await compose();
		assert.equal(subject().value, "Lunch on Friday");
		discard();
		await asked();
		press("Discard");
		await harness.waitFor(() => closed === 1, "the composer to close");
	});

	it("doesn't say that a closed message wasn't sent", async () => {
		await mount(saved);
		let answer = () => {};
		const held = new Promise<void>((resolve) => {
			answer = resolve;
		});
		onCall = loseFromSendOn(() => held);
		press("Send");
		await harness.waitFor(() => http.calls.some(isSend), "the send");
		harness.type(subject(), "Invoice, typed later");
		leave();
		answer();
		await harness.waitFor(() => /Couldn't send/.test(harness.text()), "it");

		assert.match(harness.text(), /"Invoice" may not have been sent\./);
		onCall = () => undefined;
		show({ isOpen: true, id: saved });
		await harness.waitFor(
			() => subject().value === "Invoice, typed later",
			"what was typed after Send",
		);
		await harness.wait(AUTOSAVE_MS);
		assert.equal(stored.get(saved)?.subject, "Invoice, typed later");
	});
});

it("says what to do next when a save got no answer", async () => {
	await mount(saved);
	onCall = (call) => (isWrite(call) ? lost() : undefined);
	harness.type(subject(), "Invoice 2");
	await harness.wait(AUTOSAVE_MS);

	assert.match(
		harness.text(),
		/Remit didn't answer\. Your text is still in this tab\. Change something to save it again, or open it from Drafts\./,
	);
});

for (const [what, other] of [
	["another text", "Invoice for June"],
	["an emptied field", ""],
] as const)
	it(`keeps a text that is back on the screen while ${what} waits to be saved`, async () => {
		session = signedIn();
		await mount(saved);
		const writes = () => http.calls.filter(isWrite);
		const answer = hold((call) => isWrite(call) && writes().length === 1);
		harness.type(subject(), "Invoice for May");
		await harness.waitFor(() => writes().length === 1, "the save", 4000);
		harness.type(subject(), other);
		await harness.wait(AUTOSAVE_MS);
		harness.type(subject(), "Invoice for May");
		answer();
		await harness.waitFor(
			() => stored.get(saved)?.subject === other,
			"the save that waited",
			1500,
		);
		saysNothing();
		await harness.waitFor(() => writes().length === 3, "the last save", 4000);
		leave();
		await harness.wait(50);
		onCall = () => undefined;
		show({ isOpen: true, id: saved });
		await harness.waitFor(
			() => subject().value === "Invoice for May",
			"the text",
			2000,
		);
	});

it("keeps nothing of a text that remit has when its Send is refused", async () => {
	session = signedIn();
	await mount(saved);
	harness.type(subject(), "Invoice for May");
	onCall = (call) => (isSend(call) ? httpError(400, "Refused.") : undefined);
	press("Send");
	await harness.waitFor(() => /Refused\./.test(harness.text()), "the refusal");
	await harness.wait(AUTOSAVE_MS);
	assert.equal(stored.get(saved)?.subject, "Invoice for May");
	assert.deepEqual(
		Object.keys(sessionStorage).filter((key) => /unsaved-draft/.test(key)),
		[],
	);
});

describe("a draft that another device sends", () => {
	const typeWhileItGoes = async () => {
		await mount(saved);
		const mail = stored.get(saved);
		assert.ok(mail);
		mail.status = "queued";
		harness.type(subject(), "Invoice for May");
		await harness.waitFor(
			() => /moved, sent or deleted somewhere else/.test(harness.text()),
			"the alert",
			4000,
		);
		mail.status = "failed";
	};

	it("has what was typed here once that Send fails, and no second draft", async () => {
		await typeWhileItGoes();
		harness.type(subject(), "Invoice for May and June");
		await harness.waitFor(
			() => stored.get(saved)?.subject === "Invoice for May and June",
			"the save",
			4000,
		);
		await harness.wait(50);
		assert.doesNotMatch(harness.text(), /somewhere else/);
		leave();
		await harness.wait(AUTOSAVE_MS);
		assert.deepEqual(drafts(), []);
		assert.equal(stored.get(saved)?.subject, "Invoice for May and June");
	});

	it("doesn't get the text too when that is on its way to a new draft", async () => {
		await typeWhileItGoes();
		harness.type(subject(), "Invoice for May and June");
		leave();
		await harness.wait(AUTOSAVE_MS);
		assert.deepEqual(drafts(), ["Invoice for May and June"]);
		assert.equal(stored.get(saved)?.subject, "Invoice");
	});
});

/**
 * The same draft is changed on another device. What is typed here and what was
 * typed there are both somebody's text, so neither replaces the other unasked.
 */
describe("a draft that was changed somewhere else", () => {
	const CHANGED = /This draft was changed somewhere else/;
	const changeElsewhere = (to = "Invoice from the phone") => {
		const draft = stored.get(saved);
		assert.ok(draft);
		draft.subject = to;
	};
	const loseSaves = ({ arrives }: { arrives: boolean }) => {
		onCall = (call) => {
			if (!isWrite(call)) return;
			if (arrives) change(call);
			lost();
		};
	};
	const reopen = async () => {
		show({ isOpen: false });
		await harness.wait(AUTOSAVE_MS);
		onCall = () => undefined;
		show({ isOpen: true, id: saved });
		await harness.waitFor(() => subject().value !== "", "the draft");
		await harness.wait(50);
	};
	const there = () => stored.get(saved)?.subject;

	for (const host of ["with", "without"] as const) {
		it(`shows the newest text after a save failed here, on a host ${host} a session`, async () => {
			if (host === "with") session = signedIn();
			await mount(saved);
			loseSaves({ arrives: false });
			harness.type(subject(), "Invoice from the desktop");
			await harness.wait(AUTOSAVE_MS);
			changeElsewhere();
			await reopen();
			await harness.wait(AUTOSAVE_MS);

			assert.equal(there(), "Invoice from the phone");
			assert.equal(subject().value, "Invoice from the phone");
			assert.match(harness.text(), CHANGED);

			press("Show other text");
			assert.match(harness.text(), /Subject: Invoice from the desktop/);
			press("Use this text");
			await harness.wait(AUTOSAVE_MS);
			assert.equal(subject().value, "Invoice from the desktop");
			assert.equal(there(), "Invoice from the desktop");

			await reopen();
			press("Show other text");
			assert.match(harness.text(), /Subject: Invoice from the phone/);
		});

		it(`goes on with the text here when only the answer to its save was lost, on a host ${host} a session`, async () => {
			if (host === "with") session = signedIn();
			await mount(saved);
			loseSaves({ arrives: true });
			harness.type(subject(), "Invoice 2");
			await harness.wait(AUTOSAVE_MS);
			assert.equal(there(), "Invoice 2");
			harness.type(subject(), "Invoice 3");
			await reopen();
			assert.equal(there(), "Invoice 3");

			assert.equal(subject().value, "Invoice 3");
			await harness.wait(AUTOSAVE_MS);
			assert.doesNotMatch(harness.text(), CHANGED);
		});
	}

	for (const before of ["nothing", "a save"])
		it(`doesn't save over it from a message that stayed open after ${before} failed`, async () => {
			await mount(saved);
			if (before === "a save") {
				loseSaves({ arrives: false });
				harness.type(subject(), "Invoice 2");
				await harness.wait(AUTOSAVE_MS);
				onCall = () => undefined;
			}
			changeElsewhere();
			harness.type(subject(), "Invoice 3");
			await harness.wait(AUTOSAVE_MS);

			assert.equal(there(), "Invoice from the phone");
			assert.equal(subject().value, "Invoice 3");
			assert.match(harness.text(), CHANGED);

			press("Keep mine");
			await harness.wait(AUTOSAVE_MS);
			assert.equal(there(), "Invoice 3");
			press("Show other text");
			assert.match(harness.text(), /Subject: Invoice from the phone/);
			press("Delete this text");
			assert.match(harness.text(), /Subject: Invoice from the phone/);
			press("Delete it");
			await harness.waitFor(
				() => !/other text/i.test(harness.text()),
				"the text to go",
			);
		});

	it("sends nothing until somebody chose a text", async () => {
		await mount(saved);
		changeElsewhere();
		harness.type(subject(), "Invoice 2");
		press("Send");
		await harness.waitFor(() => CHANGED.test(harness.text()), "the alert");
		press("Send");
		await harness.wait(100);
		assert.match(harness.text(), /Can't send yet/);
		assert.deepEqual(delivered, []);

		press("Show other text");
		press("Use this text");
		assert.doesNotMatch(harness.text(), /Can't send yet/);
		assert.equal(subject().value, "Invoice from the phone");
		press("Send");
		await harness.waitFor(() => closed === 1, "the composer to close");
		assert.deepEqual(delivered, ["Invoice from the phone"]);

		await harness.waitFor(
			() =>
				/Your other text wasn't sent"Invoice from the phone" went out without it\. Your text is in Drafts\./.test(
					harness.text(),
				),
			"where the other text is",
		);
		assert.deepEqual(drafts(), ["Invoice 2"]);
	});

	it("asks before it throws away a draft with two texts", async () => {
		await mount(saved);
		changeElsewhere();
		harness.type(subject(), "Invoice 2");
		press("Send");
		await harness.waitFor(() => CHANGED.test(harness.text()), "the alert");
		harness.click(harness.byLabel("Discard"));
		assert.match(harness.text(), /Discard throws that away too/);
		assert.equal(there(), "Invoice from the phone");
		press("Discard");
		await harness.waitFor(() => !stored.has(saved), "the draft to go");
	});

	it("asks before it closes, and has both texts when it is opened again", async () => {
		await mount(saved);
		changeElsewhere();
		harness.type(subject(), "Invoice 2");
		assert.match(
			JSON.stringify(await closeRequestRef.current?.()),
			/changed somewhere else\. Keep editing to choose a text/,
		);
		await reopen();
		assert.equal(subject().value, "Invoice from the phone");
		press("Show other text");
		assert.match(harness.text(), /Subject: Invoice 2/);
	});

	it("looks again before it saves text that came back while remit was away", async () => {
		await mount(saved);
		loseSaves({ arrives: false });
		harness.type(subject(), "Invoice 2");
		await harness.wait(AUTOSAVE_MS);
		changeElsewhere();
		show({ isOpen: false });
		onCall = (call) => (isWrite(call) || isRead(call) ? lost() : undefined);
		show({ isOpen: true, id: saved });
		await harness.waitFor(
			() => subject().value === "Invoice 2",
			"the text",
			4000,
		);
		onCall = () => undefined;
		await harness.wait(2 * AUTOSAVE_MS);
		harness.type(subject(), "Invoice 3");
		await harness.wait(AUTOSAVE_MS);
		assert.equal(there(), "Invoice from the phone");
		assert.match(harness.text(), CHANGED);
	});

	it("goes on with a text that remit keeps in its own way", async () => {
		await mount(saved);
		onCall = (call) =>
			isWrite(call)
				? change({ ...call, body: { ...call.body, htmlBody: "<p>Kept</p>" } })
				: undefined;
		for (const text of ["Invoice 2", "Invoice 3"]) {
			harness.type(subject(), text);
			await harness.wait(AUTOSAVE_MS);
			assert.equal(there(), text);
		}
		assert.doesNotMatch(harness.text(), CHANGED);
	});

	/** Holds the first call that matches, answered from what remit has now or later. */
	const holdFirst = (matches: (call: HttpCall) => boolean, when: string) => {
		let answer = () => {};
		const held = new Promise<void>((resolve) => {
			answer = resolve;
		});
		let isHeld = false;
		onCall = (call) => {
			if (isHeld || !matches(call)) return;
			isHeld = true;
			const early =
				when === "early" ? { ...(change(call) as object) } : undefined;
			return held.then(() => early);
		};
		return {
			reached: () => harness.waitFor(() => isHeld, "the call", 4000),
			answer: async () => {
				answer();
				await harness.wait(AUTOSAVE_MS);
			},
		};
	};
	/** Newer text is there, and a save of what was typed on is being checked. */
	const typeOnAndHoldRead = async () => {
		await mount(saved);
		changeElsewhere();
		harness.type(subject(), "Invoice 2");
		await harness.wait(AUTOSAVE_MS);
		assert.match(harness.text(), CHANGED);
		const read = holdFirst(isRead, "late");
		harness.type(subject(), "Invoice 3");
		await read.reached();
		return read;
	};

	it("doesn't save the text that was put aside while its save was being checked", async () => {
		const read = await typeOnAndHoldRead();
		press("Show other text");
		press("Use this text");
		assert.equal(subject().value, "Invoice from the phone");
		await read.answer();

		assert.equal(there(), "Invoice from the phone");
		assert.equal(subject().value, "Invoice from the phone");
		assert.doesNotMatch(harness.text(), /Couldn't save draft|Save failed/);
		press("Show other text");
		assert.match(harness.text(), /Subject: Invoice 3/);
	});

	it("saves the text that was kept while its save was being checked", async () => {
		const read = await typeOnAndHoldRead();
		press("Keep mine");
		await read.answer();

		assert.equal(there(), "Invoice 3");
		assert.equal(subject().value, "Invoice 3");
		press("Show other text");
		assert.match(harness.text(), /Subject: Invoice from the phone/);
	});

	for (const [step, matches] of [
		["check", isRead],
		["save", isWrite],
	] as const)
		for (const when of ["early", "late"])
			it(`keeps both texts when it is opened again and an older ${step} is answered ${when}`, async () => {
				await mount(saved);
				const older = holdFirst(matches, when);
				harness.type(subject(), "Invoice 2");
				await older.reached();
				changeElsewhere();
				show({ isOpen: false });
				show({ isOpen: true, id: saved });
				await harness.waitFor(
					() => subject().value === "Invoice from the phone",
					"the newest text",
				);
				await older.answer();

				assert.equal(subject().value, "Invoice from the phone");
				assert.doesNotMatch(harness.text(), /Couldn't save draft/);
				if (step === "save" && when === "late") {
					// It was on its way before the newer text was read.
					assert.match(harness.text(), /your text here isn't saved/);
					press("Keep mine");
					await harness.wait(AUTOSAVE_MS);
				} else assert.doesNotMatch(harness.text(), /isn't saved/);
				assert.equal(there(), "Invoice from the phone");
				press("Show other text");
				assert.match(harness.text(), /Subject: Invoice 2/);
			});

	it("sends nothing when the newest text took the place of the one that was being sent", async () => {
		await mount(saved);
		const save = holdFirst(isWrite, "early");
		harness.type(subject(), "Invoice 2");
		press("Send");
		await save.reached();
		changeElsewhere();
		show({ isOpen: false });
		show({ isOpen: true, id: saved });
		await harness.waitFor(
			() => subject().value === "Invoice from the phone",
			"the newest text",
		);
		await save.answer();

		assert.deepEqual(delivered, []);
		assert.equal(subject().value, "Invoice from the phone");
		press("Show other text");
		assert.match(harness.text(), /Subject: Invoice 2/);
	});

	describe("before the check of the session has answered", () => {
		/** The page itself forgets everything on a refresh, and this stays. */
		const afterRefresh = (id = saved): string[] =>
			JSON.parse(
				sessionStorage.getItem(`remit:other-draft-texts:${id}`) ??
					'{"others":[]}',
			).others.map(
				({ edits }: { edits: { subject: string } }) => edits.subject,
			);
		const putAsideUnchecked = async () => {
			let answer = () => {};
			session = new Promise((resolve) => {
				answer = () => resolve({ partitionKey: "tenant" });
			});
			await mount(saved);
			changeElsewhere();
			harness.type(subject(), "Invoice 2");
			await harness.waitFor(() => CHANGED.test(harness.text()), "it", 4000);
			press("Show other text");
			press("Use this text");
			assert.deepEqual(afterRefresh(), []);
			return async () => {
				answer();
				await harness.wait(100);
			};
		};

		it("keeps the other text for after a refresh once it answers", async () => {
			const answerCheck = await putAsideUnchecked();
			await answerCheck();
			assert.deepEqual(afterRefresh(), ["Invoice 2"]);
		});

		it("keeps it when the draft was left before the answer", async () => {
			const answerCheck = await putAsideUnchecked();
			leave();
			await answerCheck();
			assert.deepEqual(afterRefresh(), ["Invoice 2"]);
		});

		it("keeps it when a From change under way gives the draft another id", async () => {
			const answerCheck = await putAsideUnchecked();
			const moved = `${saved}-moved`;
			let answerSave = () => {};
			const held = new Promise<void>((resolve) => {
				answerSave = resolve;
			});
			onCall = (call) => {
				if (!isWrite(call)) return;
				return held.then(() => {
					const mail = { ...message(moved, ""), ...call.body };
					stored.delete(saved);
					stored.set(moved, { ...mail, outboxMessageId: moved });
					onCall = () => undefined;
					return stored.get(moved);
				});
			};
			harness.type(subject(), "Invoice 3");
			await harness.waitFor(() => http.calls.some(isWrite), "the save", 4000);
			await answerCheck();
			answerSave();
			// The same text is saved once more, now that the session is known.
			await harness.wait(AUTOSAVE_MS);
			assert.deepEqual(afterRefresh(moved), ["Invoice 2"]);
		});
	});

	describe("and is gone by then", () => {
		/** What was typed here is kept beside the text from the phone. */
		const putAside = async () => {
			window.history.replaceState(null, "", `/mail/inbox/compose/${saved}`);
			await mount(saved);
			changeElsewhere();
			harness.type(subject(), "Invoice 2");
			await harness.wait(AUTOSAVE_MS);
			await reopen();
			assert.match(harness.text(), /What you typed here isn't in it/);
		};
		const isSaidOnce = (draft: string) =>
			assert.equal(
				harness
					.text()
					.split(
						`The other text is a new draft"${draft}" was moved, sent or deleted somewhere else.`,
					).length - 1,
				1,
			);
		const isSaidInTheAlert = () => {
			assert.equal(harness.text().split("This draft was moved").length - 1, 1);
			assert.match(
				harness.text(),
				/Look in the Outbox and Sent before you send it\. The other text is in Drafts\./,
			);
		};
		const areDrafts = async (...texts: string[]) => {
			await harness.waitFor(
				() => drafts().length >= texts.length,
				"the new drafts",
			);
			await harness.wait(100);
			assert.deepEqual(drafts(), texts);
		};

		for (const host of ["with", "without"])
			it(`makes a new message of the other text when it is opened again, on a host ${host} a session`, async () => {
				if (host === "with") session = signedIn();
				await putAside();
				show({ isOpen: false });
				stored.delete(saved);
				show({ isOpen: true, id: saved });
				await harness.waitFor(() => closed === 1, "the composer to close");

				await areDrafts("Invoice 2");
				isSaidOnce("Invoice from the phone");
			});

		it("makes one of it while the text on the screen stays", async () => {
			await putAside();
			stored.delete(saved);
			harness.type(subject(), "Invoice 3");
			await harness.wait(AUTOSAVE_MS);

			assert.equal(subject().value, "Invoice 3");
			isSaidInTheAlert();
			assert.doesNotMatch(harness.text(), CHANGED);
			await areDrafts("Invoice 2");
			leave();
			await areDrafts("Invoice 2", "Invoice 3");
			assert.doesNotMatch(harness.text(), /somewhere else/);
		});

		it("makes one of the text from somewhere else that was replaced here", async () => {
			await putAside();
			press("Show other text");
			press("Use this text");
			await harness.wait(AUTOSAVE_MS);
			assert.equal(there(), "Invoice 2");
			show({ isOpen: false });
			stored.delete(saved);
			show({ isOpen: true, id: saved });
			await harness.waitFor(() => closed === 1, "the composer to close");
			await areDrafts("Invoice from the phone");
			isSaidOnce("Invoice 2");
		});

		it("says so at once when an older save finds it gone", async () => {
			window.history.replaceState(null, "", `/mail/inbox/compose/${saved}`);
			await mount(saved);
			const save = holdFirst(isWrite, "early");
			harness.type(subject(), "Invoice 2");
			await save.reached();
			changeElsewhere();
			show({ isOpen: false });
			show({ isOpen: true, id: saved });
			await harness.waitFor(
				() => subject().value === "Invoice from the phone",
				"the newest text",
			);
			stored.delete(saved);
			await save.answer();

			isSaidInTheAlert();
			await areDrafts("Invoice 2");
		});

		it("has both texts when it was left before a save found it gone", async () => {
			await putAside();
			stored.delete(saved);
			harness.type(subject(), "Invoice 3");
			leave();
			await harness.wait(AUTOSAVE_MS);

			await areDrafts("Invoice 2", "Invoice 3");
			assert.match(
				harness.text(),
				/Your text is a new draft"Invoice 3" was moved, sent or deleted somewhere else\. Look in the Outbox and Sent before you send it\./,
			);
			assert.doesNotMatch(harness.text(), /Couldn't save|Report an issue/);
		});

		it("says it once when there are more texts, and has each of them", async () => {
			await putAside();
			changeElsewhere("Invoice from the tablet");
			harness.type(subject(), "Invoice 3");
			await harness.wait(AUTOSAVE_MS);
			await reopen();
			assert.equal(subject().value, "Invoice from the tablet");
			show({ isOpen: false });
			stored.delete(saved);
			show({ isOpen: true, id: saved });
			await harness.waitFor(() => closed === 1, "the composer to close");

			await areDrafts("Invoice 2", "Invoice 3");
			isSaidOnce("Invoice from the tablet");
		});
	});
});
