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
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { onlineManager } from "@tanstack/react-query";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { act, createElement, useState } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";
import { ErrorBannerProvider } from "../ui/ErrorBannerProvider";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";
import "../../lib/client";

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
	attachments: [],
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
/** What happens to a call before or instead of its answer. */
let onCall: (call: HttpCall) => unknown;
let show: (what: { isOpen: boolean; id?: string }) => void;
const closeRequestRef: {
	current: (() => Promise<boolean | undefined>) | null;
} = { current: null };

const isSend = (call: HttpCall) => call.path.endsWith("/send");
const isWrite = ({ method, path }: HttpCall) =>
	method === "PATCH" || (method === "POST" && path.endsWith("/outbox"));
const isRead = ({ method, path }: HttpCall) =>
	method === "GET" && path.includes("/outbox/");
const lost = (): never => {
	throw new TypeError("Failed to fetch");
};

const change = (call: HttpCall): unknown => {
	if (call.path.endsWith("/config")) return { accounts: [account] };
	if (call.method === "POST" && call.path.endsWith("/outbox")) {
		created += 1;
		const draft = { ...message(`new-${created}`, ""), ...call.body };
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
	window.history.replaceState(null, "", "/mail/inbox/compose");
});
afterEach(() => {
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

	it("gives a new message without an address back, from any list", async () => {
		await mount();
		harness.type(subject(), "Not addressed yet");
		leave();
		await compose("/mail/flagged/compose");
		await harness.waitFor(
			() => subject().value === "Not addressed yet",
			"its text",
		);
		harness.click(harness.byLabel("Discard"));
		await compose();
		assert.equal(subject().value, "");
	});
});

describe("offline", () => {
	afterEach(() => onlineManager.setOnline(true));

	it("doesn't leave Close waiting for the connection", async () => {
		await mount(saved);
		onlineManager.setOnline(false);
		onCall = (call) => (isWrite(call) ? lost() : undefined);
		harness.type(subject(), "Invoice 2");

		assert.equal(await closeRequestRef.current?.(), false);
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

	it("reads the mail before the next Send, so it goes out once", async () => {
		await mount(saved);
		onCall = (call) => {
			if (isSend(call)) change(call);
			if (isSend(call) || isRead(call)) lost();
		};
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
		onCall = (call) => {
			if (isSend(call)) change(call);
			if (isSend(call) || isRead(call)) lost();
		};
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
		harness.click(harness.byLabel("Discard"));
	});

	it("doesn't say that a closed message wasn't sent", async () => {
		await mount(saved);
		let answer = () => {};
		const held = new Promise<void>((resolve) => {
			answer = resolve;
		});
		onCall = (call) => {
			if (isRead(call)) lost();
			if (isSend(call)) return held.then(lost);
		};
		press("Send");
		await harness.waitFor(() => http.calls.some(isSend), "the send");
		harness.type(subject(), "Invoice, typed later");
		leave();
		answer();
		await harness.waitFor(() => /Couldn't send/.test(harness.text()), "it");

		assert.match(harness.text(), /"Invoice" may not have been sent\./);
		onCall = () => undefined;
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
		/Remit didn't answer\. Your text is still here\. Change something to save it again\./,
	);
});
